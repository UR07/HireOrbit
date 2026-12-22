/** Resume lines can hold contact details too, and matching quotes those lines to recruiters. */
export const withoutContact = (line: string) =>
  line
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w%-]+\/?/gi, "[LinkedIn]")
    .replace(/(?:\+\d{1,3}[\s-]?)?(?<!\d)(?:\d[\s-]?){9}\d(?!\d)/g, "[phone]");
