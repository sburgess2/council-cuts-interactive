import { ResponsiveImpactNetwork } from "./components/ImpactNetwork";
import { ResponseForm } from "./components/ResponseForm";
import { cuts } from "./data/load";
import { useLiveData } from "./hooks/use-live-data";

const titleText = (count: number | null) => {
  if (!count) {
    return "How would the council's proposed budget cuts affect you?";
  }
  const people = count === 1 ? "Manawatū local" : "Manawatū locals";
  return `${count.toLocaleString()} ${people} shared how the council's proposed budget cuts would affect them`;
};

function App() {
  const { votes, impacts, options, count, online, refresh } = useLiveData();

  return (
    <main>
      <header>
        <h1>{titleText(count)}</h1>
        <p className="subtitle">
          Palmerston North City Council has proposed budget cuts. Palmy locals: tell me which
          proposed cuts would affect you, your family and friends, or your environment, and how,
          and I'll update the chart to show how many people could be affected. Select the cuts that are relevant to you by clicking the dropdown. Each dot is a proposed cut. Each thread
          links a cut to an impact. As responses come in, thicker threads and
          bigger circles will show where more people would be affected. Hover over an impact to see the cuts that they are linked to. Hover over a coloured band to see which impacts are linked to that group of cuts.
        </p>
        <p className="screen-note">This chart is best viewed on a larger screen, such as a tablet, laptop or desktop computer.</p>
      </header>

      <div className="chart">
        <ResponsiveImpactNetwork cuts={cuts} votes={votes} />
      </div>

      <ResponseForm cuts={cuts} impacts={impacts} options={options} online={online} onSubmitted={refresh} />

      <footer>
        <p>Data: Palmerston North City Council agenda, 9 December 2026.</p>
        <p>Starting links are the author's early thoughts. This isn't a scientific survey.</p>
        <p>
          New impacts suggested in the form are checked before they're added, so they won't
          appear on the chart straight away.
        </p>
        <p>
          No names or emails are collected. Your internet connection is stored as a scrambled
          code for 2 hours to stop repeat entries.
        </p>
      </footer>
    </main>
  );
}

export default App;
