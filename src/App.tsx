import { ResponsiveImpactNetwork } from "./components/ImpactNetwork";
import { cuts, votes } from "./data/load";
import { useRespondentCount } from "./hooks/use-respondent-count";

const titleText = (count: number | null) => {
  if (!count) {
    return "How could these proposed cuts impact Manawatū locals, their family and friends, and their environment?";
  }
  const people = count === 1 ? "Manawatū local" : "Manawatū locals";
  return `${count.toLocaleString()} ${people} shared how these proposed cuts could impact them, their family and friends, and their environment`;
};

function App() {
  const count = useRespondentCount();

  return (
    <main>
      <header>
        <h1>{titleText(count)}</h1>
        <p className="subtitle">
          Palmy locals: tell me which cuts would affect you and how, and I'll update the chart
          to show how many people could be affected. Each dot is a proposed cut. Each thread
          links a cut to something people could lose. As responses come in, thicker threads and
          bigger circles will show where more people are affected.
        </p>
      </header>
      <div className="chart">
        <ResponsiveImpactNetwork cuts={cuts} votes={votes} />
      </div>
    </main>
  );
}

export default App;
