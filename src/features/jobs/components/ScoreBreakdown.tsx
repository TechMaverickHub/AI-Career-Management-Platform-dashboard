/** The backend's score and its six factors, shown as returned (no client scoring). */
import { PlainText, ProgressBar, ScoreIndicator } from "@/components/common/layout-parts";
import { Badge } from "@/components/ui/badge";
import type { MatchScore } from "@/features/jobs/api";
import { formatDateTime, humanize } from "@/lib/formatters";

const FACTORS = [
  ["technical_fit", "Technical fit"],
  ["experience_fit", "Experience fit"],
  ["role_relevance", "Role relevance"],
  ["location_fit", "Location fit"],
  ["salary_fit", "Salary fit"],
  ["company_quality", "Company quality"],
] as const;

export function ScoreBreakdown({ score }: { score: MatchScore }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-2xl">
          <ScoreIndicator
            score={score.overall_score}
            band={score.band}
            stretch={score.is_stretch}
          />
        </div>
        <span className="text-xs text-muted-foreground">
          Model {score.scoring_model_version} · {formatDateTime(score.evaluated_at)}
        </span>
      </div>
      <table className="w-full text-sm">
        <caption className="sr-only">Score by factor</caption>
        <tbody>
          {FACTORS.map(([key, label]) => (
            <tr key={key} className="border-b border-border last:border-0">
              <th
                scope="row"
                className="w-40 py-1.5 pr-3 text-left font-normal text-muted-foreground"
              >
                {label}
              </th>
              <td className="py-1.5 pr-3">
                <ProgressBar value={score[key]} label={label} />
              </td>
              <td className="w-10 py-1.5 text-right tabular-nums">{score[key]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">Matched skills</h3>
          <div className="flex flex-wrap gap-1">
            {score.matched_skills.length ? (
              score.matched_skills.map((s) => (
                <Badge key={s} tone="success">
                  {s}
                </Badge>
              ))
            ) : (
              <span className="text-sm text-muted-foreground">None</span>
            )}
          </div>
        </div>
        <div>
          <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">Missing skills</h3>
          <div className="flex flex-wrap gap-1">
            {score.missing_skills.length ? (
              score.missing_skills.map((s) => (
                <Badge key={s} tone="warning">
                  {s}
                </Badge>
              ))
            ) : (
              <span className="text-sm text-muted-foreground">None</span>
            )}
          </div>
        </div>
      </div>
      {score.uncertainty.length > 0 && (
        <div>
          <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">Uncertainty</h3>
          <ul className="flex flex-col gap-1 text-sm">
            {score.uncertainty.map((u) => (
              <li key={u.factor + u.reason}>
                <span className="font-medium">{humanize(u.factor)}:</span> {humanize(u.reason)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {score.explanation && (
        <div>
          <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">
            AI explanation (does not change the score)
          </h3>
          <PlainText text={score.explanation} className="rounded-md bg-surface-muted p-3 text-sm" />
        </div>
      )}
    </div>
  );
}
