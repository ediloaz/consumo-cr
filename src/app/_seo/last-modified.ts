import { CONTENT_REVISED_ON } from "@/data/content/home";
import { DISTRIBUTORS } from "@/data/tariffs";

/**
 * Last real change of the pages: the copy or the tariff schedule, whichever
 * is newer. ISO dates compare as text.
 */
export function contentLastModified(): string {
  return [
    CONTENT_REVISED_ON,
    ...DISTRIBUTORS.map((distributor) => distributor.validFrom),
  ].reduce((latest, date) => (date > latest ? date : latest));
}
