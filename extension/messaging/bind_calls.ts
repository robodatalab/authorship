import * as fs from "node:fs";
import * as path from "node:path";
import * as TypeScript from "typescript";
import type * as Webpack from "webpack";

const FUNCTION_CALLS_MODULE = path.join(import.meta.dirname, "function_calls");
const TYPESCRIPT_FILE = /\.tsx?$/;

interface LoaderOptions {
    callerFolders: string[];
}

class Edit {
    readonly start: number;
    readonly end: number;
    readonly text: string;

    constructor(start: number, end: number, text: string) {
        this.start = start;
        this.end = end;
        this.text = text;
    }
}

class CalledName {
    readonly identifier: TypeScript.Identifier;
    readonly module: string;
    readonly remoteName: string;

    constructor(
        identifier: TypeScript.Identifier,
        module: string,
        remoteName: string,
    ) {
        this.identifier = identifier;
        this.module = module;
        this.remoteName = remoteName;
    }
}

class CallingFile {
    readonly calledNames: CalledName[] = [];
    readonly inboundChannels: TypeScript.Expression[] = [];
    readonly givenModules: CalledName[] = [];
    functionCallsName: string | null = null;
    readonly #importedModules = new Map<string, string>();
    readonly #exportedNames = new Set<string>();
    readonly #file: string;
    readonly #syntaxTree: TypeScript.SourceFile;

    constructor(source: string, file: string) {
        this.#file = file;
        this.#syntaxTree = TypeScript.createSourceFile(
            file,
            source,
            TypeScript.ScriptTarget.Latest,
            true,
        );
        for (const statement of this.#syntaxTree.statements) {
            this.#readImport(statement);
            this.#readExport(statement);
        }
        if (this.functionCallsName !== null) {
            this.#readCalls(this.#syntaxTree);
        }
    }

    #readImport(statement: TypeScript.Statement): void {
        if (!TypeScript.isImportDeclaration(statement)) {
            return;
        }
        const names = statement.importClause?.namedBindings;
        if (names === undefined || !TypeScript.isNamespaceImport(names)) {
            return;
        }
        const specifier = statement.moduleSpecifier as TypeScript.StringLiteral;
        const folder = path.dirname(this.#file);
        const module = specifier.text.startsWith(".")
            ? path.resolve(folder, specifier.text)
            : specifier.text;
        this.#importedModules.set(names.name.text, module);
        if (module === FUNCTION_CALLS_MODULE) {
            this.functionCallsName = names.name.text;
        }
    }

    #readExport(statement: TypeScript.Statement): void {
        const flags = TypeScript.getCombinedModifierFlags(
            statement as TypeScript.DeclarationStatement,
        );
        if ((flags & TypeScript.ModifierFlags.Export) === 0) {
            return;
        }
        const declarations = TypeScript.isVariableStatement(statement)
            ? statement.declarationList.declarations
            : [statement as TypeScript.DeclarationStatement];
        for (const { name } of declarations) {
            if (name !== undefined) {
                const exportedName = name.getText();
                this.#exportedNames.add(exportedName);
            }
        }
    }

    #readCalls(node: TypeScript.Node): void {
        if (TypeScript.isCallExpression(node)) {
            const calledName = node.expression.getText();
            if (calledName === `${this.functionCallsName}.call`) {
                const nameCalled = this.#calledNameIn(node.arguments[0]);
                this.calledNames.push(nameCalled);
            }
            if (calledName === `${this.functionCallsName}.bindInboundChannel`) {
                this.#readInboundChannel(node.arguments);
            }
        }
        for (const child of node.getChildren()) {
            this.#readCalls(child);
        }
    }

    #readInboundChannel([
        channel,
        givenModules,
    ]: TypeScript.NodeArray<TypeScript.Expression>): void {
        if (givenModules === undefined) {
            this.inboundChannels.push(channel);
            return;
        }
        const { properties } =
            givenModules as TypeScript.ObjectLiteralExpression;
        for (const property of properties) {
            const identifier = property.name as TypeScript.Identifier;
            const name = identifier.text;
            const module = this.#importedModules.get(name)!;
            const moduleId = moduleIdOf(module);
            const givenModule = new CalledName(
                identifier,
                module,
                `"${moduleId}": ${name}`,
            );
            this.givenModules.push(givenModule);
        }
    }

    #calledNameIn(calledFunction: TypeScript.Expression): CalledName {
        let owner = calledFunction;
        while (
            TypeScript.isPropertyAccessExpression(owner) ||
            TypeScript.isElementAccessExpression(owner) ||
            TypeScript.isNonNullExpression(owner)
        ) {
            owner = owner.expression;
        }
        const identifier = owner as TypeScript.Identifier;
        const name = owner.getText();
        const remoteModule = `${this.functionCallsName}.remoteModule`;
        const importedModule = this.#importedModules.get(name);
        if (importedModule !== undefined) {
            const moduleId = moduleIdOf(importedModule);
            return new CalledName(
                identifier,
                importedModule,
                `${remoteModule}<typeof ${name}>("${moduleId}")`,
            );
        }
        const thisModule = this.#file.replace(TYPESCRIPT_FILE, "");
        const thisModuleId = moduleIdOf(thisModule);
        if (this.#exportedNames.has(name)) {
            return new CalledName(
                identifier,
                thisModule,
                `${remoteModule}<{ ${name}: typeof ${name} }>("${thisModuleId}").${name}`,
            );
        }
        const start = calledFunction.getStart();
        const { line } = this.#syntaxTree.getLineAndCharacterOfPosition(start);
        const fileId = moduleIdOf(this.#file);
        const functionName = calledFunction.getText();
        throw new Error(
            `${fileId}:${line + 1}: ${functionName} is not imported or exported`,
        );
    }
}

export function bindCalls(
    source: string,
    file: string,
    callerFolders: string[],
): string {
    if (!source.includes("function_calls")) {
        return source;
    }
    const callingFile = new CallingFile(source, file);
    const edits: Edit[] = [];
    const { calledNames, givenModules, inboundChannels } = callingFile;
    for (const { identifier, remoteName } of [
        ...calledNames,
        ...givenModules,
    ]) {
        const start = identifier.getStart();
        const end = identifier.getEnd();
        const edit = new Edit(start, end, remoteName);
        edits.push(edit);
    }
    if (inboundChannels.length === 0) {
        return applyEdits(source, edits);
    }
    let imports = "";
    const tableEntries: string[] = [];
    const calledModules = findCalledModules(callerFolders);
    for (const { module } of givenModules) {
        calledModules.delete(module);
    }
    const orderedModules = [...calledModules].sort();
    for (const [index, module] of orderedModules.entries()) {
        const moduleId = moduleIdOf(module);
        imports += `import * as CalledModule${index} from "${module}"; `;
        tableEntries.push(`"${moduleId}": CalledModule${index}`);
    }
    const table = tableEntries.join(", ");
    for (const channel of inboundChannels) {
        const channelEnd = channel.getEnd();
        const edit = new Edit(channelEnd, channelEnd, `, { ${table} }`);
        edits.push(edit);
    }
    const boundSource = applyEdits(source, edits);
    return imports + boundSource;
}

export default function bindCallsLoader(
    this: Webpack.LoaderContext<LoaderOptions>,
    source: string,
): string {
    const { callerFolders } = this.getOptions();
    if (source.includes(".bindInboundChannel(")) {
        for (const folder of callerFolders) {
            this.addContextDependency(folder);
        }
    }
    return bindCalls(source, this.resourcePath, callerFolders);
}

function findCalledModules(callerFolders: string[]): Set<string> {
    const calledModules = new Set<string>();
    for (const folder of callerFolders) {
        const files = fs.readdirSync(folder, {
            recursive: true,
            encoding: "utf8",
        });
        for (const fileName of files) {
            if (!TYPESCRIPT_FILE.test(fileName)) {
                continue;
            }
            const file = path.join(folder, fileName);
            const source = fs.readFileSync(file, "utf8");
            const callingFile = new CallingFile(source, file);
            for (const { module } of callingFile.calledNames) {
                calledModules.add(module);
            }
        }
    }
    return calledModules;
}

function moduleIdOf(module: string): string {
    if (!path.isAbsolute(module)) {
        return module;
    }
    const projectFolder = process.cwd();
    return path.relative(projectFolder, module).replaceAll(path.sep, "/");
}

function compareStarts(first: Edit, second: Edit): number {
    return first.start - second.start;
}

function applyEdits(source: string, edits: Edit[]): string {
    const orderedEdits = [...edits].sort(compareStarts);
    let editedSource = "";
    let copiedUntil = 0;
    for (const edit of orderedEdits) {
        editedSource += source.slice(copiedUntil, edit.start) + edit.text;
        copiedUntil = edit.end;
    }
    return editedSource + source.slice(copiedUntil);
}
