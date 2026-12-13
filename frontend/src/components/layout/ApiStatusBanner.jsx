import { useSelector } from "react-redux";
import { selectBetsStatus, selectBetsError } from "../../store/betsSlice";
import { config } from "../../config/appConfig";

/* A strip under the navbar when the backend can't be reached at all.
   Developers get a hint about starting the API; visitors never see it. */
export default function ApiStatusBanner() {
  const status = useSelector(selectBetsStatus);
  const error = useSelector(selectBetsError);
  if (status !== "failed") return null;
  return (
    <div className="api-banner" role="alert">
      {config.isProd
        ? <>BOLBET can’t reach its server right now. Please try again in a minute.</>
        : <>Can’t reach the BOLBET server: {error} Start the backend with <code>npm run dev</code> in the backend folder.</>}
    </div>
  );
}
