import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Icon from "../components/ui/Icon";
import Section from "../components/ui/Section";
import SearchBox from "../components/ui/SearchBox";
import Pagination from "../components/ui/Pagination";
import { EmptyState, ErrorState, Skeletons } from "../components/ui/StateViews";
import TextInput from "../components/form/TextInput";
import TextArea from "../components/form/TextArea";
import PostCard from "../components/wall/PostCard";
import EditPostModal from "../components/wall/EditPostModal";
import { fetchWall, createPost, selectWall, WALL_PAGE_SIZE } from "../store/wallSlice";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import { useForm } from "../hooks/useForm";
import { validatePost } from "../utils/validators";

/* The Wall: CRUD through Redux async thunks, with search + pagination done by the server (LIMIT/OFFSET). */
export default function WallPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { user } = useAuth();
  const wall = useSelector(selectWall);
  const [search, setSearch] = useState("");
  const query = useDebounce(search.trim(), 400);
  const [paging, setPaging] = useState({ query: "", page: 1 });
  const page = paging.query === query ? paging.page : 1;
  const [editing, setEditing] = useState(null);

  // Fetch whenever the page or search changes. The thunk's "condition" skips
  // the request if Redux already holds that exact page.
  useEffect(() => { dispatch(fetchWall({ page, query })); }, [dispatch, page, query]);

  const form = useForm({
    initialValues: { title: "", body: "" },
    validate: validatePost,
    onSubmit: async values => {
      try {
        await dispatch(createPost({ title: values.title.trim(), body: values.body.trim() })).unwrap();
        toast("Hot take posted");
        form.reset();
        setSearch("");
        setPaging({ query: "", page: 1 });
        dispatch(fetchWall({ page: 1, query: "", force: true }));
      } catch (message) {
        toast(message, "error");
      }
    }
  });

  const totalPages = Math.max(1, Math.ceil(wall.total / WALL_PAGE_SIZE));
  function goToPage(p) { setPaging({ query, page: p }); window.scrollTo({ top: 0, behavior: "smooth" }); }
  const retry = () => dispatch(fetchWall({ page, query, force: true }));

  let list;
  if (wall.status === "loading" || wall.status === "idle") list = <Skeletons count={4} height={180} />;
  else if (wall.status === "failed") list = <ErrorState message={wall.error} onRetry={retry} />;
  else if (wall.items.length === 0) list = <EmptyState title="Nothing here yet">{query ? "No posts match that search." : "Be the first to post."}</EmptyState>;
  else list = wall.items.map(post => (
    <PostCard key={post.id} post={post} busy={wall.busyIds.includes(post.id)} onEdit={setEditing} />
  ));

  return (
    <Section title="The Wall" subtitle="Hot takes from around campus. Post, edit, delete, repeat. Use #tags in your take.">
      <div className="two-col">
        <div className="form-card sticky">
          <h3 style={{ fontSize: 20, marginBottom: 14 }}>Drop a hot take</h3>
          {user ? (
            <>
              <form onSubmit={form.handleSubmit} noValidate>
                <TextInput form={form} name="title" label="Headline" required maxLength={80} counter
                           placeholder="The library is the new club" />
                <TextArea form={form} name="body" label="Your take" required maxLength={280}
                          placeholder="Hear me out... #library" />
                <button type="submit" className="btn" style={{ width: "100%" }} disabled={wall.creating}>
                  {wall.creating ? <><span className="spinner" /> Posting</> : "Post it"}
                </button>
              </form>
              <p className="field-hint" style={{ marginTop: 12 }}>Posting as @{user.username}.</p>
            </>
          ) : (
            <p className="field-hint">
              <Link to="/login" style={{ textDecoration: "underline" }}>Log in</Link> or{" "}
              <Link to="/join" style={{ textDecoration: "underline" }}>join</Link> to post on the Wall.
            </p>
          )}
        </div>

        <div>
          <div className="filters">
            <SearchBox value={search} onChange={setSearch} placeholder="Search the wall..." pending={search.trim() !== query} />
            <button className="btn-outline" onClick={retry} aria-label="Refresh"><Icon name="refresh" size={16} /></button>
          </div>
          {wall.status === "succeeded" && (
            <p className="result-meta">
              Page {page} of {totalPages} · {wall.total} posts{query ? ' matching "' + query + '"' : ""}
            </p>
          )}
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>{list}</div>
          {wall.status === "succeeded" && <Pagination page={page} totalPages={totalPages} onChange={goToPage} />}
        </div>
      </div>
      <EditPostModal key={editing ? editing.id : "none"} post={editing} onClose={() => setEditing(null)} />
    </Section>
  );
}
