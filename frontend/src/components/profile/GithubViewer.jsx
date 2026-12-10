import { useEffect } from "react";
import Icon from "../ui/Icon";
import TextInput from "../form/TextInput";
import { EmptyState, ErrorState, Skeletons } from "../ui/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useForm } from "../../hooks/useForm";
import { fetchGithub } from "../../api/externalApi";
import { errorMessage } from "../../api/client";
import { validateGithub } from "../../utils/validators";

const MESSAGES = { 404: "No GitHub user goes by that name." };

export default function GithubViewer() {
  const { user, linkGithub } = useAuth();
  const toast = useToast();
  const gh = useAsync();

  const form = useForm({
    initialValues: { username: (user && user.github) || "" },
    validate: validateGithub,
    onSubmit: async values => { await gh.run(() => fetchGithub(values.username.trim()), MESSAGES); }
  });

  // Load the linked account once when the tab opens.
  useEffect(() => {
    if (user && user.github) gh.run(() => fetchGithub(user.github), MESSAGES);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleLink(login) {
    try {
      await linkGithub(login);                  // PATCH /api/users/me/github
      toast("GitHub linked");
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  const data = gh.data;
  return (
    <div>
      <form onSubmit={form.handleSubmit} noValidate className="filters" style={{ alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <TextInput form={form} name="username" placeholder="GitHub username, e.g. torvalds" aria-label="GitHub username" />
        </div>
        <button type="submit" className="btn" disabled={gh.status === "loading"}>
          {gh.status === "loading" ? <><span className="spinner" /> Loading</> : "Look up"}
        </button>
      </form>

      {gh.status === "idle" && <EmptyState title="Show off your dev cred">Look up any GitHub profile, then link your own to your Bolbet profile.</EmptyState>}
      {gh.status === "loading" && <div className="grid"><Skeletons count={3} height={120} /></div>}
      {gh.status === "error" && <div className="grid"><ErrorState message={gh.error} onRetry={gh.retry} /></div>}
      {gh.status === "success" && data && (
        <>
          <div className="card gh">
            <img src={data.profile.avatar_url} alt={data.profile.login} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <h3>{data.profile.name || data.profile.login}</h3>
              <div className="handle">@{data.profile.login}{data.profile.location ? " · " + data.profile.location : ""}</div>
              {data.profile.bio && <p className="bio">{data.profile.bio}</p>}
              <div className="gh-stats">
                <div><b>{data.profile.public_repos}</b><span>Repos</span></div>
                <div><b>{data.profile.followers.toLocaleString()}</b><span>Followers</span></div>
                <div><b>{data.profile.following}</b><span>Following</span></div>
                <div><b>{data.profile.created_at.slice(0, 4)}</b><span>Joined</span></div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a className="btn-outline btn-sm" href={data.profile.html_url} target="_blank" rel="noopener noreferrer">
                GitHub <Icon name="external" size={13} />
              </a>
              {user && user.github !== data.profile.login && (
                <button className="btn btn-sm" onClick={() => handleLink(data.profile.login)}>Link to my profile</button>
              )}
              {user && user.github === data.profile.login && <span className="status win">Linked</span>}
            </div>
          </div>
          <h3 style={{ fontSize: 18, margin: "24px 0 14px" }}>Recently updated repos</h3>
          <div className="grid">
            {data.repos.length === 0 && <EmptyState title="No public repos yet" />}
            {data.repos.map(repo => (
              <a key={repo.id} className="card repo" href={repo.html_url} target="_blank" rel="noopener noreferrer">
                <h4>{repo.name}<Icon name="external" size={14} /></h4>
                <p>{repo.description || "No description."}</p>
                <div className="lang"><span>{repo.language || "—"}</span><span>★ {repo.stargazers_count}</span><span>Forks {repo.forks_count}</span></div>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
