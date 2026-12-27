import { sharedKey } from "@/lib/key";
import { Home } from "./home";

// Only whether a key exists is sent to the browser, never the key.
export default function Page() {
  return <Home hasSharedKey={!!sharedKey()} />;
}
