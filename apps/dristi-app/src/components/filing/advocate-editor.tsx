"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { advocateAddedElsewhere } from "@/lib/filing/advocates";
import { getCaseFilingRepository } from "@/lib/filing/data";
import { ADVOCATE_SEARCH_MIN_LENGTH, type FoundAdvocate } from "@/lib/filing/data/cases-api";
import { complainantChoices, isPartyInPerson, representedIndices } from "@/lib/filing/selectors";
import { useFiling } from "@/lib/filing/store";
import { decodeAdvocate, encodeAdvocate, type AdvocateValue } from "@/lib/filing/targets";
import { Identifier } from "@/components/chrome/identifier";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field";
import { ComboField } from "@/components/filing/inputs";

const NONE: AdvocateValue = { advocateId: "", barNumber: "", name: "", forComplainants: [] };

/**
 * One advocate and the complainants they act for, as a correction's card holds them: found in
 * the register by name or bar number, as at filing, and picked for the complainants they appear
 * for. The name follows the bar registration, so it is never typed. `rowIndex` is the advocate's
 * place in the filing, to tell them from the others when the search offers someone already added.
 */
export function AdvocateEditor({
  value,
  onChange,
  rowIndex,
  label,
  idPrefix,
}: {
  value: string;
  onChange: (value: string) => void;
  rowIndex: number;
  label: string;
  idPrefix: string;
}) {
  const t = useTranslations();
  const { draft } = useFiling();
  const current = decodeAdvocate(value) ?? NONE;
  const represented = representedIndices(draft.complainants);
  const choices = complainantChoices(draft.complainants);
  const selected = current.forComplainants.filter((k) => represented.includes(k));
  const allSelected = represented.length > 0 && selected.length === represented.length;
  const forLabel =
    selected.length === 0
      ? t("advocateSection_selectComplainants")
      : allSelected && represented.length === choices.length
        ? t("advocateSection_allComplainants")
        : selected.map((k) => choices[k]).join(", ");

  const edit = (patch: Partial<AdvocateValue>) =>
    onChange(encodeAdvocate({ ...current, ...patch }));
  const toggle = (k: number) =>
    edit({
      forComplainants: current.forComplainants.includes(k)
        ? current.forComplainants.filter((at) => at !== k)
        : [...current.forComplainants, k].sort((a, b) => a - b),
    });

  /* The register's search, run again on every keystroke; only the latest answer is shown. */
  const [query, setQuery] = React.useState("");
  const [register, setRegister] = React.useState<FoundAdvocate[]>([]);
  const [failed, setFailed] = React.useState(false);
  const latest = React.useRef<AbortController | null>(null);
  const search = async (text: string) => {
    latest.current?.abort();
    const controller = new AbortController();
    latest.current = controller;
    try {
      const rows = await getCaseFilingRepository().searchAdvocates(text, controller.signal);
      if (controller.signal.aborted) return;
      setRegister(rows);
      setFailed(false);
    } catch {
      if (controller.signal.aborted) return;
      setRegister([]);
      setFailed(true);
    }
  };
  const rowId = draft.advocates[rowIndex]?.id ?? "";
  const addedElsewhere = (found: FoundAdvocate) =>
    advocateAddedElsewhere(draft.advocates, rowId, {
      advocateId: found.id,
      barNumber: found.barNumber,
    });

  return (
    <div className="flex flex-col gap-4">
      <Field className="gap-2">
        <FieldTitle className="text-body-compact">{t("advocateSection_advocateFor")}</FieldTitle>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              aria-label={t("advocateSection_advocateFor")}
              className="w-full justify-between font-normal"
            >
              <span
                className={
                  selected.length === 0
                    ? "min-w-0 truncate text-muted-foreground"
                    : "min-w-0 truncate"
                }
              >
                {forLabel}
              </span>
              <ChevronDownIcon
                data-icon="inline-end"
                aria-hidden
                className="text-muted-foreground"
              />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuCheckboxItem
              checked={allSelected}
              onCheckedChange={() => edit({ forComplainants: allSelected ? [] : represented })}
              onSelect={(event) => event.preventDefault()}
            >
              {t("advocateSection_allComplainants")}
            </DropdownMenuCheckboxItem>
            {choices.map((choice, k) => {
              const inPerson = isPartyInPerson(draft.complainants[k]);
              return (
                <DropdownMenuCheckboxItem
                  key={choice}
                  checked={!inPerson && selected.includes(k)}
                  disabled={inPerson}
                  onCheckedChange={() => toggle(k)}
                  onSelect={(event) => event.preventDefault()}
                >
                  <span className="min-w-0 truncate">{choice}</span>
                  {inPerson ? (
                    <span className="ml-auto pl-3 text-caption font-medium text-muted-foreground">
                      {t("advocateSection_inPerson")}
                    </span>
                  ) : null}
                </DropdownMenuCheckboxItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </Field>

      {current.advocateId ? (
        <Field className="gap-2">
          <FieldTitle className="text-body-compact">{label}</FieldTitle>
          <div className="flex items-start gap-3 rounded-lg bg-surface-sunken p-4">
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-success bg-success-muted text-success-muted-foreground"
            >
              <CheckIcon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body font-semibold text-foreground">{current.name}</p>
              <p className="truncate text-caption text-muted-foreground">
                <Identifier
                  value={current.barNumber}
                  label={t("advocateSection_barRegistration")}
                />
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                edit({ advocateId: "", barNumber: "", name: "" });
              }}
            >
              {t("advocateSection_change")}
            </Button>
          </div>
        </Field>
      ) : (
        <Field className="gap-2">
          <FieldLabel htmlFor={`${idPrefix}-search`} className="text-body-compact">
            {label}
          </FieldLabel>
          <ComboField
            id={`${idPrefix}-search`}
            value={query}
            onChange={(text: string) => {
              setQuery(text);
              void search(text);
            }}
            items={register}
            filter={null}
            onSelect={(item) => {
              const found = item as FoundAdvocate;
              setQuery("");
              edit({ advocateId: found.id, barNumber: found.barNumber, name: found.name });
            }}
            itemKey={(item) => (item as FoundAdvocate).id}
            itemLabel={(item) => (item as FoundAdvocate).name}
            itemDisabled={(item) => addedElsewhere(item as FoundAdvocate)}
            renderItem={(item) => {
              const found = item as FoundAdvocate;
              return (
                <span className="flex w-full min-w-0 items-center gap-3">
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{found.name}</span>
                    <span className="truncate text-caption text-muted-foreground">
                      <Identifier
                        value={found.barNumber}
                        label={t("advocateSection_barRegistration")}
                        copyable={false}
                      />
                    </span>
                  </span>
                  {addedElsewhere(found) ? (
                    <span className="ml-auto shrink-0 text-caption text-muted-foreground">
                      {t("advocateSection_alreadyAdded")}
                    </span>
                  ) : null}
                </span>
              );
            }}
            placeholder={t("advocateSection_nameOrBarNumber")}
            emptyLabel={
              failed
                ? t("advocateSection_weCouldntSearchRightNowTry")
                : query.trim().length < ADVOCATE_SEARCH_MIN_LENGTH
                  ? t("advocateSection_startTypingAnAdvocatesNameOr")
                  : t("advocateSection_noApprovedAdvocateByThatName")
            }
            ariaLabel={label}
          />
        </Field>
      )}
    </div>
  );
}
