import { useSelector } from "react-redux";
import { selectBetsStatus, selectBetsError } from "../../store/betsSlice";

/* A strip under the navbar when the backend can't be reached at all. */
export default function ApiStatusBanner() {
  const status = useSelector(selectBetsStatus);
  const error = useSelector(selectBetsError);
  if (status !== "failed") return null;
  return (
    <div className="api-banner" role="alert">
      Can't reach the BOLBET server: {error} Start the backend with "npm run dev" in the backend folder.
    </div>
  );
}
