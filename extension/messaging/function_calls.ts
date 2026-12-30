import * as TypedSerialization from "./typed_serialization";

export interface Disposable {
    dispose(): unknown;
}

export interface OutboundChannel {
    postMessage(message: string): unknown;
}

export interface InboundChannel {
    onDidReceiveMessage(listener: (message: string) => void): Disposable;
}

interface FunctionCall {
    functionPath: string[];
    args: unknown[];
}

interface FunctionReturn {
    isFunctionFound: boolean;
    value: unknown;
    error: string | null;
}

interface Payload {
    callId: string;
    functionCall: FunctionCall | null;
    functionReturn: FunctionReturn | null;
}

export async function call<Args extends unknown[], Result>(
    remoteFunction: (...args: Args) => Result,
    ...args: Args
): Promise<Awaited<Result>> {
    const functionPath = REMOTE_PATHS.get(remoteFunction)!;
    const serializedArgs = args.map(TypedSerialization.serializeValue);
    const pendingReturns: Promise<FunctionReturn>[] = [];
    for (const outboundChannel of OUTBOUND_CHANNELS) {
        const pendingReturn = outboundChannel.sendCall({
            functionPath,
            args: serializedArgs,
        });
        pendingReturns.push(pendingReturn);
    }
    const { value, error } = await firstReturn(pendingReturns, functionPath);
    if (error !== null) {
        throw new Error(error);
    }
    const result = TypedSerialization.deserializeValue(value);
    return result as Awaited<Result>;
}

export function bindOutboundChannel(channel: OutboundChannel): Disposable {
    const outboundChannel = new BoundOutboundChannel(channel);
    OUTBOUND_CHANNELS.add(outboundChannel);
    return outboundChannel;
}

export function bindInboundChannel(
    channel: InboundChannel,
    calledModules: Record<string, object> = {},
): Disposable {
    return new BoundInboundChannel(channel, calledModules);
}

export function addRef(object: object, name: string): Disposable {
    if (name in REGISTERED_OBJECTS) {
        throw new Error(`An object is already registered as "${name}"`);
    }
    const registeredObject = new RegisteredObject(object, name);
    REGISTERED_OBJECTS[name] = registeredObject;
    return registeredObject;
}

export async function ref<RemoteType extends object>(
    name: string,
): Promise<RemoteType> {
    const registeredObject = createRemoteObject([
        REGISTERED_OBJECTS_ID,
        name,
    ]) as RegisteredObject;
    await call(registeredObject.isRegistered);
    return registeredObject.object as RemoteType;
}

export { registerTypes } from "./typed_serialization";

export function remoteModule<Module extends object>(moduleId: string): Module {
    const module = createRemoteObject([moduleId]);
    return module as Module;
}

const REGISTERED_OBJECTS_ID = "registered_objects";

const REGISTERED_OBJECTS: Record<string, RegisteredObject> =
    Object.create(null);

class RegisteredObject implements Disposable {
    constructor(
        readonly object: object,
        private readonly name: string,
    ) {}

    isRegistered(): boolean {
        return true;
    }

    dispose(): void {
        delete REGISTERED_OBJECTS[this.name];
    }
}

const REMOTE_PATHS = new WeakMap<object, string[]>();

class RemoteObject implements ProxyHandler<object> {
    constructor(private readonly path: string[]) {}

    get(_target: object, memberName: string | symbol): object {
        const memberPath = [...this.path, String(memberName)];
        return createRemoteObject(memberPath);
    }
}

function createRemoteObject(path: string[]): object {
    const remoteObject = new RemoteObject(path);
    const proxy = new Proxy({}, remoteObject);
    REMOTE_PATHS.set(proxy, path);
    return proxy;
}

async function firstReturn(
    pendingReturns: Promise<FunctionReturn>[],
    functionPath: string[],
): Promise<FunctionReturn> {
    const functionName = functionPath.join(".");
    if (pendingReturns.length === 0) {
        throw new Error(
            `Cannot reach ${functionName}: no outbound channel is bound`,
        );
    }
    try {
        return await Promise.any(pendingReturns);
    } catch {
        const [moduleId, objectName] = functionPath;
        throw new Error(
            moduleId === REGISTERED_OBJECTS_ID
                ? `No object is registered as "${objectName}"`
                : `Nothing to call at ${functionName}`,
        );
    }
}

const OUTBOUND_CHANNELS = new Set<BoundOutboundChannel>();

class BoundOutboundChannel implements Disposable {
    private readonly pendingReturns = new Map<
        string,
        PromiseWithResolvers<FunctionReturn>
    >();

    constructor(private readonly channel: OutboundChannel) {}

    sendCall(functionCall: FunctionCall): Promise<FunctionReturn> {
        const callId = crypto.randomUUID();
        const pendingReturn = Promise.withResolvers<FunctionReturn>();
        this.pendingReturns.set(callId, pendingReturn);
        this.sendPayload({ callId, functionCall, functionReturn: null });
        return pendingReturn.promise;
    }

    sendPayload(payload: Payload): void {
        const message = JSON.stringify(payload);
        this.channel.postMessage(message);
    }

    receiveReturn(callId: string, functionReturn: FunctionReturn): void {
        const pendingReturn = this.pendingReturns.get(callId);
        this.pendingReturns.delete(callId);
        if (functionReturn.isFunctionFound) {
            pendingReturn?.resolve(functionReturn);
        } else {
            pendingReturn?.reject();
        }
    }

    dispose(): void {
        OUTBOUND_CHANNELS.delete(this);
        for (const pendingReturn of this.pendingReturns.values()) {
            pendingReturn.reject();
        }
    }
}

const CHANNELS_TO_REGISTERED_OBJECTS = new Map<
    InboundChannel,
    BoundInboundChannel
>();

class BoundInboundChannel implements Disposable {
    private readonly messageListener: Disposable;
    private readonly calledModules: Record<string, object>;
    private lastCall = Promise.resolve();

    constructor(
        private readonly channel: InboundChannel,
        calledModules: Record<string, object>,
    ) {
        this.calledModules = { ...calledModules };
        if (!CHANNELS_TO_REGISTERED_OBJECTS.has(channel)) {
            CHANNELS_TO_REGISTERED_OBJECTS.set(channel, this);
            this.calledModules[REGISTERED_OBJECTS_ID] = REGISTERED_OBJECTS;
        }
        const listener = this.receivePayload.bind(this);
        this.messageListener = channel.onDidReceiveMessage(listener);
    }

    dispose(): void {
        this.messageListener.dispose();
        if (CHANNELS_TO_REGISTERED_OBJECTS.get(this.channel) === this) {
            CHANNELS_TO_REGISTERED_OBJECTS.delete(this.channel);
        }
    }

    private receivePayload(message: string): void {
        const { callId, functionCall, functionReturn }: Payload =
            JSON.parse(message);
        if (functionReturn !== null) {
            for (const outboundChannel of OUTBOUND_CHANNELS) {
                outboundChannel.receiveReturn(callId, functionReturn);
            }
        }
        if (
            functionCall !== null &&
            functionCall.functionPath[0] in this.calledModules
        ) {
            this.lastCall = this.runAfter(this.lastCall, callId, functionCall);
        }
    }

    private async runAfter(
        previousCall: Promise<void>,
        callId: string,
        functionCall: FunctionCall,
    ): Promise<void> {
        await previousCall;
        const functionReturn = await this.run(functionCall);
        for (const outboundChannel of OUTBOUND_CHANNELS) {
            outboundChannel.sendPayload({
                callId,
                functionCall: null,
                functionReturn,
            });
        }
    }

    private async run({
        functionPath,
        args,
    }: FunctionCall): Promise<FunctionReturn> {
        const ownerPath = functionPath.slice(0, -1);
        const owner = this.localObjectAt(ownerPath);
        const localFunction = this.localObjectAt(functionPath);
        if (typeof localFunction !== "function") {
            return { isFunctionFound: false, value: null, error: null };
        }
        try {
            const deserializedArgs = args.map(
                TypedSerialization.deserializeValue,
            );
            const result = await localFunction.apply(owner, deserializedArgs);
            const value = TypedSerialization.serializeValue(result);
            JSON.stringify(value);
            return { isFunctionFound: true, value, error: null };
        } catch (failure) {
            const error =
                failure instanceof Error ? failure.message : String(failure);
            return { isFunctionFound: true, value: null, error };
        }
    }

    private localObjectAt(path: string[]): unknown {
        let localObject: unknown = this.calledModules;
        for (const memberName of path) {
            const owner = (localObject ?? {}) as Record<string, unknown>;
            localObject = owner[memberName];
        }
        return localObject;
    }
}
