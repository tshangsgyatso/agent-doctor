import { renderJson } from "./json.js";
import { renderMarkdown } from "./markdown.js";
import { renderPretty } from "./pretty.js";
import { renderSarif } from "./sarif.js";
export function renderReport(report, format, options) {
    switch (format) {
        case "json":
            return renderJson(report);
        case "markdown":
            return renderMarkdown(report, { fixHints: options.fixHints });
        case "sarif":
            return renderSarif(report);
        case "pretty":
        default:
            return renderPretty(report, options);
    }
}
//# sourceMappingURL=index.js.map