import { useStore } from "../../store/AppStore";
import { greeting } from "./Home";
import { BlankPage } from "./BlankPage";

/* /#/home/first-visit | App Shell, Home highlighted | not built yet */
export default function HomeFirstVisit() {
  const { state } = useStore();
  const name = state.user?.name;
  return (
    <BlankPage
      title={name ? `${greeting()}, ${name}` : greeting()}
      subtitle="What are you working on today?"
      frames={[{ name: "Home/First visit", node: "1337:14067" }]}
    />
  );
}
