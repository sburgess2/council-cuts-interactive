import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { votes as snapshotVotes } from "../data/load";
import type { Vote } from "../lib/layout";

export type Impact = { id: number; label: string };

export type CutOption = { cut: string; impact_id: number };

type LinkCount = { cut: string; impact: string; n: number };

type LiveData = {
  votes: Vote[];
  impacts: Impact[];
  options: CutOption[];
  count: number | null;
} | null;

const fetchLiveData = async (): Promise<LiveData> => {
  if (!supabase) return null;

  const [links, approved, options, respondents] = await Promise.all([
    supabase.rpc("get_link_counts"),
    supabase.from("impacts").select("id, label").order("label"),
    supabase.from("cut_options").select("cut, impact_id"),
    supabase.rpc("get_respondent_count"),
  ]);

  if (links.error || approved.error || options.error) return null;

  return {
    votes: (links.data as LinkCount[]).map((d) => ({ cut: d.cut, impact: d.impact, agree: d.n })),
    impacts: approved.data as Impact[],
    options: options.data as CutOption[],
    count: respondents.error ? null : (respondents.data as number),
  };
};

export const useLiveData = () => {
  const [votes, setVotes] = useState<Vote[]>(snapshotVotes);
  const [impacts, setImpacts] = useState<Impact[]>([]);
  const [options, setOptions] = useState<CutOption[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [online, setOnline] = useState<boolean | null>(supabase ? null : false);

  const apply = useCallback((data: LiveData) => {
    if (!data) {
      setOnline((prev) => prev === true);
      return;
    }
    setVotes(data.votes);
    setImpacts(data.impacts);
    setOptions(data.options);
    setCount(data.count);
    setOnline(true);
  }, []);

  const refresh = useCallback(() => {
    fetchLiveData().then(apply);
  }, [apply]);

  useEffect(() => {
    fetchLiveData().then(apply);
    const timer = setInterval(() => fetchLiveData().then(apply), 30000);
    return () => clearInterval(timer);
  }, [apply]);

  return { votes, impacts, options, count, online, refresh };
};
