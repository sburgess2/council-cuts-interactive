import { ResponsiveImpactNetwork } from "./components/ImpactNetwork";
import { cuts, votes } from "./data/load";

function App() {
  return (
    <main>
      <div className="chart">
        <ResponsiveImpactNetwork cuts={cuts} votes={votes} />
      </div>
    </main>
  );
}

export default App;
