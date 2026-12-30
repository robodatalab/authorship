/**
 * Allows `FunctionCalls.call()` to reference a function that exists
 * in a non-importable namespace, for example a function of the
 * server called by the client.
 *
 * `bindCalls()` runs at build time and generates an index of functions
 * that can be called by `FunctionCalls.call` mechanism.
 *
 * At build time, webpack builds both namespaces from the same project folder and runs
 * `bindCalls()` as a loader on the files of each one. The `callerFolders` option in
 * `webpack.config.js` tells it where the source of the other namespace is, and the code locates
 * all files there that use `FunctionCalls.call()` (see `findCallingFiles`). For every function
 * passed to it, the code finds the module that exports the function (see `CallingFile`) and
 * adds that module to the index. The index is then handed to
 * `FunctionCalls.bindInboundChannel()`, which runs the functions when calls arrive, and the
 * function in the call is replaced with its path in the index (see `bindCalls`). The classes of
 * the arguments and results are indexed in the same way (see `SentTypes`).
 *
 * Any exported function can be called. The file that exports it needs no changes.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import * as TypeScript from "typescript";
import type * as Webpack from "webpack";

const FUNCTION_CALLS_MODULE = path.join(import.meta.dirname, "function_calls");
const TYPESCRIPT_FILE = /\.tsx?$/;
const SOURCE_EXTENSION = /(\.d)?\.tsx?$/;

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
    hasCalls = false;
    readonly file: string;
    readonly #importedModules = new Map<string, string>();
    readonly #exportedNames = new Set<string>();
    readonly #referenceNames = new Set<string>();
    readonly #syntaxTree: TypeScript.SourceFile;

    constructor(source: string, file: string) {
        this.file = file;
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
            this.#readReferences(this.#syntaxTree);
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
        const folder = path.dirname(this.file);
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

    #readReferences(node: TypeScript.Node): void {
        if (
            TypeScript.isVariableDeclaration(node) &&
            this.#isReference(node.initializer)
        ) {
            const name = node.name.getText();
            this.#referenceNames.add(name);
        }
        if (
            TypeScript.isBinaryExpression(node) &&
            node.operatorToken.kind === TypeScript.SyntaxKind.EqualsToken &&
            this.#isReference(node.right)
        ) {
            const name = node.left.getText();
            this.#referenceNames.add(name);
        }
        for (const child of node.getChildren()) {
            this.#readReferences(child);
        }
    }

    #isReference(value: TypeScript.Expression | undefined): boolean {
        return (
            value !== undefined &&
            TypeScript.isAwaitExpression(value) &&
            TypeScript.isCallExpression(value.expression) &&
            value.expression.expression.getText() ===
                `${this.functionCallsName}.ref`
        );
    }

    #isCallOnReference(calledFunction: TypeScript.Expression): boolean {
        let owner = calledFunction;
        while (
            TypeScript.isPropertyAccessExpression(owner) ||
            TypeScript.isElementAccessExpression(owner) ||
            TypeScript.isNonNullExpression(owner)
        ) {
            owner = owner.expression;
            const name = owner.getText();
            if (this.#referenceNames.has(name)) {
                return true;
            }
        }
        return false;
    }

    #readCalls(node: TypeScript.Node): void {
        if (TypeScript.isCallExpression(node)) {
            const calledName = node.expression.getText();
            if (calledName === `${this.functionCallsName}.call`) {
                this.hasCalls = true;
                const [calledFunction] = node.arguments;
                if (!this.#isCallOnReference(calledFunction)) {
                    const nameCalled = this.#calledNameIn(calledFunction);
                    this.calledNames.push(nameCalled);
                }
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
        const thisModule = this.file.replace(TYPESCRIPT_FILE, "");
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
        const fileId = moduleIdOf(this.file);
        const functionName = calledFunction.getText();
        throw new Error(
            `${fileId}:${line + 1}: ${functionName} is not imported or exported`,
        );
    }
}

class SentTypes {
    readonly modules = new Set<string>();
    readonly #program: TypeScript.Program;
    readonly #checker: TypeScript.TypeChecker;
    readonly #typesRead = new Set<TypeScript.Type>();

    constructor(callingFiles: CallingFile[]) {
        const projectFolder = process.cwd();
        const configFile = path.join(projectFolder, "tsconfig.json");
        const { config } = TypeScript.readConfigFile(
            configFile,
            TypeScript.sys.readFile,
        );
        const { options } = TypeScript.parseJsonConfigFileContent(
            config,
            TypeScript.sys,
            projectFolder,
        );
        const files: string[] = [];
        for (const { file } of callingFiles) {
            files.push(file);
        }
        this.#program = TypeScript.createProgram(files, options);
        this.#checker = this.#program.getTypeChecker();
        for (const { file, functionCallsName } of callingFiles) {
            const syntaxTree = this.#program.getSourceFile(file);
            if (syntaxTree !== undefined) {
                this.#readCalls(syntaxTree, `${functionCallsName}.call`);
            }
        }
    }

    #readCalls(node: TypeScript.Node, callName: string): void {
        if (
            TypeScript.isCallExpression(node) &&
            node.expression.getText() === callName
        ) {
            const args = node.arguments.slice(1);
            for (const sentValue of [...args, node]) {
                const type = this.#checker.getTypeAtLocation(sentValue);
                this.#readType(type);
            }
        }
        for (const child of node.getChildren()) {
            this.#readCalls(child, callName);
        }
    }

    #readType(type: TypeScript.Type): void {
        if (this.#typesRead.has(type)) {
            return;
        }
        this.#typesRead.add(type);
        if (type.isUnionOrIntersection()) {
            this.#readTypes(type.types);
            return;
        }
        const typeArguments = this.#checker.getTypeArguments(
            type as TypeScript.TypeReference,
        );
        this.#readTypes(typeArguments);
        const [declaration] = type.symbol?.declarations ?? [];
        if (declaration === undefined) {
            return;
        }
        const sourceFile = declaration.getSourceFile();
        if (this.#program.isSourceFileDefaultLibrary(sourceFile)) {
            return;
        }
        if (!TypeScript.isClassDeclaration(declaration)) {
            for (const field of type.getProperties()) {
                const fieldType = this.#checker.getTypeOfSymbol(field);
                this.#readType(fieldType);
            }
            return;
        }
        const classType = this.#checker.getTypeOfSymbol(type.symbol);
        if (
            type.getProperty("serialize") !== undefined &&
            classType.getProperty("deserialize") !== undefined
        ) {
            const module = sourceFile.fileName.replace(SOURCE_EXTENSION, "");
            this.modules.add(module);
        }
    }

    #readTypes(types: readonly TypeScript.Type[]): void {
        for (const type of types) {
            this.#readType(type);
        }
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
    const callingFiles = callingFile.hasCalls ? [callingFile] : [];
    if (inboundChannels.length === 0) {
        const registrations = registerSentTypes(
            callingFiles,
            callingFile.functionCallsName!,
        );
        const boundSource = applyEdits(source, edits);
        return registrations + boundSource;
    }
    let imports = "";
    const tableEntries: string[] = [];
    const callers = findCallingFiles(callerFolders);
    const calledModules = new Set<string>();
    for (const caller of callers) {
        for (const { module } of caller.calledNames) {
            calledModules.add(module);
        }
    }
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
    const registrations = registerSentTypes(
        [...callingFiles, ...callers],
        callingFile.functionCallsName!,
    );
    const boundSource = applyEdits(source, edits);
    return registrations + imports + boundSource;
}

function registerSentTypes(
    callingFiles: CallingFile[],
    functionCallsName: string,
): string {
    if (callingFiles.length === 0) {
        return "";
    }
    let imports = "";
    let registrations = "";
    const { modules } = new SentTypes(callingFiles);
    const orderedModules = [...modules].sort();
    for (const [index, module] of orderedModules.entries()) {
        const moduleId = moduleIdOf(module);
        imports += `import * as SentModule${index} from "${module}"; `;
        registrations += `${functionCallsName}.registerTypes("${moduleId}", SentModule${index}); `;
    }
    return imports + registrations;
}

export default function bindCallsLoader(
    this: Webpack.LoaderContext<LoaderOptions>,
    source: string,
): string {
    const { callerFolders } = this.getOptions();
    this.cacheable(!source.includes("function_calls"));
    if (source.includes(".bindInboundChannel(")) {
        for (const folder of callerFolders) {
            this.addContextDependency(folder);
        }
    }
    return bindCalls(source, this.resourcePath, callerFolders);
}

function findCallingFiles(callerFolders: string[]): CallingFile[] {
    const callingFiles: CallingFile[] = [];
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
            if (callingFile.hasCalls) {
                callingFiles.push(callingFile);
            }
        }
    }
    return callingFiles;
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
