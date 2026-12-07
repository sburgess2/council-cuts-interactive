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
  const { votes, people, impacts, options, count, online, refresh } = useLiveData();

  return (
    <main>
      <header>
        <h1>{titleText(count)}</h1>
        <p className="subtitle">
          Palmerston North City Council has proposed budget cuts. Palmy locals: tell me which
          proposed cuts would affect you, your family and friends, or your environment, and how.
          I'll then update the chart to show how many people could be affected. As people respond, a thicker line means more
          people link that cut to that impact, and a bigger circle means more people would feel
          that impact. Hover over an impact to see the cuts that they are linked to. Hover over a coloured band to see which impacts are linked to that group of cuts.
        </p>
        <p className="screen-note">This chart is best viewed on a larger screen, such as a tablet, laptop or desktop computer.</p>
      </header>

      <div className="chart">
        <ResponsiveImpactNetwork cuts={cuts} votes={votes} people={people} />
      </div>

      <ResponseForm cuts={cuts} impacts={impacts} options={options} online={online} onSubmitted={refresh} />

      <footer>
        <p>
          Data: Palmerston North City Council agenda, 9 December 2026. This isn't a scientific
          survey. New impacts suggested in the form are checked before they're added, so they
          won't appear on the chart straight away. No names or emails are collected. To stop
          repeat entries, a scrambled code of your internet connection is stored and used to
          block a second answer from the same connection for 2 hours, so if you share a
          connection with someone who has already answered, you may need to wait.
        </p>
        <p className="credit">Created by Sara Burgess, Greenhood Data.</p>
      </footer>
    </main>
  );
}

export default App;
