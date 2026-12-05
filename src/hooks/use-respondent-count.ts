import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export const useRespondentCount = () => {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    const load = async () => {
      const { data, error } = await client.rpc("get_respondent_count");
      if (!error && typeof data === "number") setCount(data);
    };

    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  return count;
};
