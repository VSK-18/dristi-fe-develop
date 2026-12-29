"use client";

import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { OtherCase } from "@/lib/filing/types";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { TextField } from "@/components/filing/inputs";
import { RemoveButton } from "@/components/filing/repeat-lists";

/**
 * The other complaints pending between the same parties, as a list of rows: the court and the
 * case number of each. Used where one value has to hold the whole list — a correction's card —
 * since the filing form lays the same rows out as fields of its own.
 */
export function OtherCasesEditor({
  rows,
  onChange,
  idPrefix,
}: {
  rows: readonly OtherCase[];
  onChange: (rows: OtherCase[]) => void;
  idPrefix: string;
}) {
  const t = useTranslations();
  const edit = (i: number, patch: Partial<OtherCase>) =>
    onChange(rows.map((row, at) => (at === i ? { ...row, ...patch } : row)));
  return (
    <div className="flex flex-col gap-4">
      {rows.map((row, i) => (
        <div key={i} className="flex items-end gap-3">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Field className="gap-2">
              <FieldLabel htmlFor={`${idPrefix}-court-${i}`} className="text-body-compact">
                {t("jurisdictionSection_court")}
              </FieldLabel>
              <TextField
                id={`${idPrefix}-court-${i}`}
                value={row.court}
                onChange={(court) => edit(i, { court })}
                placeholder={t("jurisdictionSection_eGJmfcIi")}
              />
            </Field>
            <Field className="gap-2">
              <FieldLabel htmlFor={`${idPrefix}-case-${i}`} className="text-body-compact">
                {t("jurisdictionSection_caseNumber")}
              </FieldLabel>
              <TextField
                id={`${idPrefix}-case-${i}`}
                value={row.caseNumber}
                onChange={(caseNumber) => edit(i, { caseNumber })}
                placeholder={t("jurisdictionSection_eGCc4822025")}
              />
            </Field>
          </div>
          {rows.length > 1 ? (
            <RemoveButton
              label={t("jurisdictionSection_removeCaseValue", { value: String(i + 1) })}
              onClick={() => onChange(rows.filter((_, at) => at !== i))}
            />
          ) : null}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="w-fit"
        onClick={() => onChange([...rows, { court: "", caseNumber: "" }])}
      >
        <PlusIcon data-icon="inline-start" aria-hidden />
        {t("jurisdictionSection_addMore")}
      </Button>
    </div>
  );
}
