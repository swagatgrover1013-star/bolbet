import { config } from "../../config/appConfig";

export default function Footer() {
  return (
    <footer>
      <div className="name">BOL<span>BET</span></div>
      <p>No real money changes hands here, just clout. Built for fun.</p>
      <p>React · Redux Toolkit · Context API · Node.js + Express · MySQL · TVMaze and GitHub APIs</p>
      <p className="build-info">{config.appName} v{config.version} · {config.mode} build</p>
    </footer>
  );
}
