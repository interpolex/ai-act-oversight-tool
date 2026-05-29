import { useState, useEffect } from "react";
import type { Questionnaire } from "@/types/questionnaire";
import { AssessmentWizard } from "@/components/assessment/AssessmentWizard";

function App() {
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/questionnaires/article14.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load questionnaire: ${res.status}`);
        return res.json();
      })
      .then((data: Questionnaire) => setQuestionnaire(data))
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-destructive">{error}</p>
      </div>
    );
  }

  if (!questionnaire) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading assessment...</p>
      </div>
    );
  }

  return <AssessmentWizard questionnaire={questionnaire} />;
}

export default App;
