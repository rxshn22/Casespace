import { useStore } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/ | App Shell, Home highlighted | not built yet */
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Home() {
  const { state } = useStore();
  const name = state.user?.name;
  return (
    <BlankPage
      title={name ? `${greeting()}, ${name}` : greeting()}
      subtitle="What are you working on today?"
      frames={[{ name: "Home", node: "289:3757" }]}
    />
  );
}
