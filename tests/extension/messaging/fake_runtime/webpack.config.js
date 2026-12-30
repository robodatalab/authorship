const path = require("node:path");

const messagingTests = path.resolve(__dirname, "..");
const messaging = path.resolve(__dirname, "../../../../extension/messaging");

module.exports = {
    target: "node",
    mode: "none",
    entry: path.resolve(__dirname, "fake_runtime.ts"),
    output: { filename: "fake_runtime.js" },
    resolve: { extensions: [".ts", ".js"] },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: [
                    { loader: "ts-loader", options: { transpileOnly: true } },
                    {
                        loader: path.resolve(messaging, "bind_calls.ts"),
                        options: { callerFolders: [messagingTests] },
                    },
                ],
            },
        ],
    },
};
