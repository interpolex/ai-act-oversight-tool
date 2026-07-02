const EXPLORAI_URL = "https://explorai.eu/";

const linkClass =
  "font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors";

export function Footer() {
  return (
    <footer className="shrink-0 border-t p-6 text-center text-xs text-muted-foreground/60 leading-relaxed">
      <p className="mx-auto">
        Developed by{" "}
        <a
          href="https://www.linkedin.com/in/chmielewskikamil/"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Kamil Chmielewski
        </a>
        ,{" "}
        <a
          href="https://www.linkedin.com/in/dler-faily-348abb397/"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Dler Faily
        </a>
        , and{" "}
        <a
          href="https://www.linkedin.com/in/stanis%C5%82aw-pachnik-882575299/"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Stanis&#322;aw Pachnik
        </a>{" "}
        as part of a{" "}
        <a
          href="/thesis.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          thesis
        </a>
        , in research collaboration between{" "}
        <a
          href="https://www.chalmers.se/en/"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Chalmers
        </a>
        ,{" "}
        <a
          href="https://www.gu.se/en/"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          University of Gothenburg
        </a>
        , and{" "}
        <a
          href={EXPLORAI_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          ExplorAI
        </a>
        .
      </p>
    </footer>
  );
}
