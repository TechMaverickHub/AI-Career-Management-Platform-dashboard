/** Picks a resume, converts it in the browser and hands the Markdown to an AI extraction. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { errorMessage } from "@/lib/errors";
import { resumeToMarkdown, ResumeFileError } from "@/lib/resume/resume-to-markdown";

interface Props {
  extractingLabel: string;
  extracting: boolean;
  /** Sends the text; reports its own failure through `onError` so Retry can be offered. */
  onExtract: (
    body: { filename: string; markdown: string },
    onError: (error: unknown) => void,
  ) => void;
}

export function ResumeFileStep({ extractingLabel, extracting, onExtract }: Props) {
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<{ message: string; retry: boolean } | null>(null);

  const run = async (file: File) => {
    setLastFile(file);
    setError(null);
    setReading(true);
    let markdown: string;
    try {
      markdown = await resumeToMarkdown(file);
    } catch (e) {
      const message = e instanceof ResumeFileError ? e.message : "This file could not be read.";
      setError({ message, retry: false });
      return;
    } finally {
      setReading(false);
    }
    onExtract({ filename: file.name, markdown }, (e) =>
      setError({ message: errorMessage(e), retry: true }),
    );
  };

  const busy = reading || extracting;
  return (
    <div className="flex flex-col gap-3">
      <Field label="Resume file (PDF or DOCX, up to 5 MB)">
        {(p) => (
          <Input
            {...p}
            type="file"
            accept=".pdf,.docx"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void run(file);
            }}
          />
        )}
      </Field>
      <div aria-live="polite" className="text-sm text-muted-foreground">
        {reading && "Reading resume…"}
        {extracting && extractingLabel}
      </div>
      {error && (
        <div role="alert" className="rounded-md bg-danger-muted px-3 py-2 text-sm text-danger">
          {error.message}
          {error.retry && lastFile && (
            <Button
              size="sm"
              variant="secondary"
              className="ml-2"
              disabled={busy}
              onClick={() => void run(lastFile)}
            >
              Retry
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
