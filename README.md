# Behat Go To Step Definition

A VSCode extension for PHP/Symfony Behat projects that enables **Go to Definition** navigation from Gherkin `.feature` files directly to the corresponding PHP step method.

## Features

- **F12 / Ctrl+Click** on any Gherkin step → jumps to the PHP method
- **Hover** on a step → shows the method name, file path and matched pattern
- **Status bar indicator** showing the number of loaded step definitions
- **Auto-refresh** when a `*Context.php` file is saved
- **Manual rescan** by clicking the status bar item

## Supported annotation styles

```php
/** @Given I am on the homepage */

/**
 * @When the self check-in of the stay :reservationId is requested for the :try time
 */

/**
 * @When a unit move is operated from :oldUnitId to :newUnitId
 */

/** @Then /^the response status code should be (\d+)$/ */
```

All Behat parameter styles are supported:

| Style | Example | Matches |
|---|---|---|
| Named param | `:reservationId` | any value |
| Turnip param | `{reservationId}` | any value |
| Native regex | `/^foo (\d+)$/` | native regex |
| Optional token | `(optional)` | present or absent |

Values wrapped in double quotes in `.feature` files are automatically stripped before matching, which is how Behat itself handles parameters:

```gherkin
# Both lines will match the same step definition
When a unit move is operated from "room-A" to "room-B"
When a unit move is operated from room-A to room-B
```

## Installation

### From source (development)

```bash
git clone https://github.com/xfifix/vscode-behat-goto.git
cd vscode-behat-goto
npm install
code .
# Press F5 to launch Extension Development Host
```

### As a .vsix package

```bash
npm install -g @vscode/vsce
vsce package
code --install-extension vscode-behat-goto-0.1.0.vsix
```

## Configuration

| Setting | Default | Description |
|---|---|---|
| `behatGoto.contextFilePattern` | `**/*Context.php` | Glob pattern to find step definition files |
| `behatGoto.contextPaths` | `["features/bootstrap", "tests/Behat", "src"]` | Folders to search (relative to workspace root) |

Example `settings.json`:

```json
{
  "behatGoto.contextFilePattern": "**/*Context.php",
  "behatGoto.contextPaths": ["features/bootstrap", "tests/Behat"]
}
```

## Project structure

```
src/
├── extension.ts          # Entry point, registers providers and file watcher
├── stepParser.ts         # Extracts the Gherkin step text at cursor position
├── contextScanner.ts     # Scans *Context.php files and caches definitions
├── patternMatcher.ts     # Converts Behat patterns to RegExp, performs matching
└── definitionProvider.ts # VSCode DefinitionProvider and HoverProvider
```

## Requirements

- VSCode `^1.85.0`
- A PHP/Symfony Behat project with `*Context.php` step definition files
- The [Cucumber (Gherkin) Full Support](https://marketplace.visualstudio.com/items?itemName=alexkrechik.cucumberautocomplete) extension is recommended for `.feature` syntax highlighting (not required)

## Known limitations

- Step definitions using `TableNode` or `PyStringNode` as the only argument (no inline pattern) are not navigable
- Multi-annotation steps (one method with multiple `@Given/@When/@Then`) are fully supported

## Contributing

Pull requests are welcome. For major changes, please open an issue first.

## License

MIT
