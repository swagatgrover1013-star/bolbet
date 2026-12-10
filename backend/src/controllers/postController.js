import { query, withTransaction } from "../config/db.js";
import { mapPost } from "../utils/mappers.js";
import { forbidden, notFound } from "../utils/httpError.js";

const POST_SELECT = `
  SELECT p.*,
         EXISTS (SELECT 1 FROM post_likes pl WHERE pl.post_id = p.post_id AND pl.user_id = ?) AS liked
    FROM v_wall_posts p`;

async function getPost(postId, userId) {
  const rows = await query(POST_SELECT + " WHERE p.post_id = ?", [userId || null, postId]);
  return rows.length ? mapPost(rows[0]) : null;
}

/* Only the author may edit or delete a post. */
async function assertOwner(postId, user) {
  const rows = await query("SELECT user_id FROM posts WHERE post_id = ?", [postId]);
  if (!rows.length) throw notFound("That post doesn't exist.");
  if (rows[0].user_id !== user.id && user.role !== "admin") throw forbidden("You can only change your own posts.");
}

/* "#exams are #cooked"  ->  ["exams", "cooked"]  (or ["campus"] if none) */
function extractTags(text) {
  const found = [...text.matchAll(/#([a-z0-9_]{2,30})/gi)].map(m => m[1].toLowerCase());
  const unique = [...new Set(found)].slice(0, 4);
  return unique.length ? unique : ["campus"];
}

/* GET /api/posts?page=1&limit=6&q=library  ->  server-side search + pagination */
export async function list(req, res) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 6));
  const q = String(req.query.q || "").trim();

  let where = "";
  const params = [];
  if (q) {
    const like = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";       // escape LIKE wildcards
    where = " WHERE p.title LIKE ? OR p.body LIKE ? OR p.username LIKE ?";
    params.push(like, like, like);
  }

  const [{ total }] = await query("SELECT COUNT(*) AS total FROM v_wall_posts p" + where, params);
  const rows = await query(
    POST_SELECT + where + " ORDER BY p.created_at DESC, p.post_id DESC LIMIT ? OFFSET ?",
    [req.user ? req.user.id : null, ...params, limit, (page - 1) * limit]
  );
  res.json({ posts: rows.map(mapPost), total, page, limit });
}

/* POST /api/posts  { title, body }  ->  post + tags in one transaction */
export async function create(req, res) {
  const title = req.body.title.trim();
  const body = req.body.body.trim();
  const tags = extractTags(body);

  const postId = await withTransaction(async conn => {
    const [result] = await conn.query("INSERT INTO posts (user_id, title, body) VALUES (?, ?, ?)", [req.user.id, title, body]);
    await conn.query("INSERT IGNORE INTO tags (name) VALUES ?", [tags.map(t => [t])]);
    await conn.query(
      "INSERT INTO post_tags (post_id, tag_id) SELECT ?, tag_id FROM tags WHERE name IN (?)",
      [result.insertId, tags]
    );
    return result.insertId;
  });

  res.status(201).json(await getPost(postId, req.user.id));
}

/* PUT /api/posts/:id  { title, body }  (a trigger marks it edited + audits it) */
export async function update(req, res) {
  await assertOwner(req.params.id, req.user);
  await query("UPDATE posts SET title = ?, body = ? WHERE post_id = ?",
    [req.body.title.trim(), req.body.body.trim(), req.params.id]);
  res.json(await getPost(req.params.id, req.user.id));
}

/* DELETE /api/posts/:id  (likes and tags go too: ON DELETE CASCADE) */
export async function remove(req, res) {
  await assertOwner(req.params.id, req.user);
  await query("DELETE FROM posts WHERE post_id = ?", [req.params.id]);
  res.json({ id: req.params.id });
}

/* POST /api/posts/:id/like  ->  toggles your like */
export async function toggleLike(req, res) {
  const exists = await query("SELECT 1 FROM posts WHERE post_id = ?", [req.params.id]);
  if (!exists.length) throw notFound("That post doesn't exist.");

  const removed = await query("DELETE FROM post_likes WHERE user_id = ? AND post_id = ?", [req.user.id, req.params.id]);
  if (removed.affectedRows === 0) {
    await query("INSERT INTO post_likes (user_id, post_id) VALUES (?, ?)", [req.user.id, req.params.id]);
  }
  const post = await getPost(req.params.id, req.user.id);
  res.json({ id: post.id, liked: post.liked, likes: post.likes });
}
