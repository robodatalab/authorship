import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as ImageCell from "authordoc/cells/image_cell";
import "./ImageCell.css";

interface AuthorFileEditorImageCellProps {
    cell: ImageCell.ImageCell;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorImageCell({
    cell,
    sendMessagesToVscode,
}: AuthorFileEditorImageCellProps) {
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Image",
            said: cell.src,
            placeholder: "cover.jpg",
            onSaid: (src) => {
                const image = new ImageCell.ImageCell(
                    src,
                    cell.fullPage,
                    cell.source,
                    cell.folded,
                    cell.at,
                    cell.uniqueId,
                );
                SendRuntimeCommands.replaceTheCell(sendMessagesToVscode, image);
            },
        },
    ];
    const checkboxes: AuthorFileEditorCellFields.AuthorFileEditorCellCheckbox[] =
        [
            {
                label: "On a page of its own",
                isChecked: cell.fullPage,
                onChecked: (fullPage) => {
                    const image = new ImageCell.ImageCell(
                        cell.src,
                        fullPage,
                        cell.source,
                        cell.folded,
                        cell.at,
                        cell.uniqueId,
                    );
                    SendRuntimeCommands.replaceTheCell(
                        sendMessagesToVscode,
                        image,
                    );
                },
            },
        ];

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell>
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Image
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <AuthorFileEditorCellFields.AuthorFileEditorCellFields
                        fields={fields}
                        checkboxes={checkboxes}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
                {cell.src ? (
                    <AuthorFileEditorCell.AuthorFileEditorCellCard>
                        <img
                            className="image-cell-picture"
                            src={cell.src}
                            alt=""
                        />
                    </AuthorFileEditorCell.AuthorFileEditorCellCard>
                ) : null}
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: ImageCell.IMAGE,
    menuLabel: "Image",
    insertMenuGroup: "secondary",
});
