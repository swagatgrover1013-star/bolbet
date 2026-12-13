import { memo } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import Icon from "../ui/Icon";
import { deletePost, togglePostLike } from "../../store/wallSlice";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { avatarUrl, timeAgo } from "../../utils/format";

function PostCard({ post, busy, onEdit }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const mine = Boolean(user && post.userId === user.id);

  async function handleLike() {
    if (!user) { toast("Log in to like posts", "info"); navigate("/login"); return; }
    try { await dispatch(togglePostLike(post.id)).unwrap(); }
    catch (message) { toast(message, "error"); }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this post?")) return;
    try {
      await dispatch(deletePost(post.id)).unwrap();
      toast("Post deleted", "info");
    } catch (message) {
      toast(message, "error");
    }
  }

  return (
    <article className={"post" + (mine ? " mine" : "") + (busy ? " busy" : "")}>
      <div className="post-head">
        <img src={avatarUrl(post.avatar)} alt="" />
        <div>
          <div className="who">@{post.author}{mine ? " (you)" : ""}</div>
          <div className="when">{timeAgo(post.createdAt)}{post.edited ? " · edited" : ""}</div>
        </div>
        {busy && <span className="spinner push-right" style={{ color: "var(--lime)" }} />}
      </div>
      <h4>{post.title}</h4>
      <p>{post.body}</p>
      {post.tags.length > 0 && <div className="tag-row">{post.tags.map(t => <span className="tag" key={t}>#{t}</span>)}</div>}
      <div className="post-actions">
        <button className={"react" + (post.liked ? " liked" : "")} onClick={handleLike} aria-pressed={post.liked}>
          <Icon name="heart" size={14} /> {post.likes}
        </button>
        {mine && (
          <>
            <button className="react push-right" onClick={() => onEdit(post)}><Icon name="edit" size={14} /> Edit</button>
            <button className="react danger" onClick={handleDelete} aria-label="Delete post"><Icon name="trash" size={14} /></button>
          </>
        )}
      </div>
    </article>
  );
}

// Props are a post object (kept by reference by Redux), a boolean and a state
// setter (always the same function), so memo lets unchanged posts skip re-rendering.
export default memo(PostCard);
