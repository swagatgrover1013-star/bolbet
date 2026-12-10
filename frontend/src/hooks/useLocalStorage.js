import { useEffect, useState } from "react";
import { storage } from "../utils/storage";

/* useState that survives a page refresh. */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => storage.load(key, initialValue));
  useEffect(() => {
    if (value === null || value === undefined) storage.remove(key);
    else storage.save(key, value);
  }, [key, value]);
  return [value, setValue];
}
