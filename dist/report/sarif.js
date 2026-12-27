import { RULES } from "../rules/catalog.js";
import { TOOL_NAME, TOOL_URL, VERSION } from "../version.js";
function sarifLevel(severity) {
    if (severity === "error")
        return "error";
    if (severity === "warn")
        return "warning";
    return "note";
}
function resultFromFinding(finding) {
    const region = {};
    if (finding.line)
        region.startLine = finding.line;
    if (finding.column)
        region.startColumn = finding.column;
    const physicalLocation = {
        artifactLocation: { uri: finding.file.replaceAll("\\", "/") },
    };
    if (Object.keys(region).length > 0)
        physicalLocation.region = region;
    const result = {
        ruleId: finding.ruleId,
        level: sarifLevel(finding.severity),
        message: { text: finding.message },
        locations: [{ physicalLocation }],
    };
    if (finding.path) {
        result.locations = [
            {
                physicalLocation,
                logicalLocations: [{ fullyQualifiedName: finding.path, kind: "member" }],
            },
        ];
    }
    if (finding.hint) {
        result.fixes = [
            {
                description: { text: finding.hint },
            },
        ];
    }
    return result;
}
export function renderSarif(report) {
    const sarif = {
        $schema: "https://json.schemastore.org/sarif-2.1.0.json",
        version: "2.1.0",
        runs: [
            {
                tool: {
                    driver: {
                        name: TOOL_NAME,
                        version: VERSION,
                        informationUri: TOOL_URL,
                        rules: RULES.map((rule) => ({
                            id: rule.id,
                            name: rule.name,
                            shortDescription: { text: rule.description },
                            help: { text: rule.help },
                            defaultConfiguration: { level: sarifLevel(rule.severity) },
                            properties: { category: rule.category, severity: rule.severity },
                        })),
                    },
                },
                invocations: [
                    {
                        executionSuccessful: report.summary.errors === 0,
                        properties: {
                            healthScore: report.summary.score,
                            filesScanned: report.summary.filesScanned,
                        },
                    },
                ],
                results: report.findings.map(resultFromFinding),
            },
        ],
    };
    return `${JSON.stringify(sarif, null, 2)}\n`;
}
//# sourceMappingURL=sarif.js.map