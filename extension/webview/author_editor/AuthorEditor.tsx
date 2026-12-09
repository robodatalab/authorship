import * as React from "react";
import * as ReactDom from "react-dom";
import * as ReactDomClient from "react-dom/client";
import { MainMenu } from "../author_editor_old/canvas/MainMenu";

interface RenderedCell {
    markdown: string;
    title: string;
    properties: dict[string, string];
}

interface AuthorEditorProps {
    cells: RenderedCell;
}

interface Scrollable {
    scrollBy(distance: number): void;
}

interface LocateableText {
    distanceToText(text: string): number | null;
}

export class AuthorEditor
    extends React.Component<AuthorEditorProps>
    implements Scrollable, LocateableText
{
    private readonly storyPane = React.createRef<HTMLDivElement>();

    render() {
        const { cells } = this.props;
        return (
            <VerticalContainer>
                <MainMenu>
                    <MenuOption command={}/>
                    <MenuOption command={}/>
                </MainMenu>
                <HorizontalContainer>
                    <Tabs>
                        <Card title="Graph">
                            <Graph></Graph>
                        </Card>
                        <Card title="Metadata">
                            {cells
                                .filter((cell) => isMetadataCell(cell))
                                .map((cell) => (
                                    <CellRenderer cell={cell} />
                                ))}
                        </Card>
                    </Tabs>
                    <Card title="Story" ref={this.storyPane}>
                        {cells
                            .filter((cell) => isContentCell(cell))
                            .map((cell) => (
                                <CellRenderer cell={cell} />
                            ))}
                    </Card>
                </HorizontalContainer>
            </VerticalContainer>
        );
    }

    scrollBy(distance: number): void {
        const storyPane = this.storyPane.current;
        if (storyPane === null) {
            return;
        }
        storyPane.scrollTop += distance;
    }

    distanceToText(text: string): number | null {
        const storyPane = this.storyPane.current;
        if (storyPane === null) {
            return null;
        }
        const storyPaneOnScreen = storyPane.getBoundingClientRect();
        const textNodes = document.createTreeWalker(storyPane, NodeFilter.SHOW_TEXT);
        for (let textNode = textNodes.nextNode(); textNode !== null; textNode = textNodes.nextNode()) {
            const nodeText = textNode.textContent ?? "";
            const textStart = nodeText.indexOf(text);
            if (textStart >= 0) {
                const textRange = document.createRange();
                textRange.setStart(textNode, textStart);
                textRange.setEnd(textNode, textStart + text.length);
                const textOnScreen = textRange.getBoundingClientRect();
                return textOnScreen.top - storyPaneOnScreen.top;
            }
        }
        return null;
    }
}

class ZoomController {
    constructor(private readonly editor: Scrollable & LocateableText) {}

    focusOn(text: string): void {
        const distance = this.editor.distanceToText(text);
        if (distance === null) {
            return;
        }
        this.editor.scrollBy(distance);
    }
}

function mountAuthorEditor(cells: RenderedCell) {
    const page = document.getElementById("author-file-editor-root")!;
    const root = ReactDomClient.createRoot(page);
    const editorRef = React.createRef<AuthorEditor>();
    const authorEditor = <AuthorEditor cells={cells} ref={editorRef} />;
    ReactDom.flushSync(() => {
        root.render(authorEditor);
    });
    const editor = editorRef.current!;
    const zoom = new ZoomController(editor);
    zoom.focusOn("hello world");
}

function CellRenderer({markdown, title, properties}: RenderedCell) {
    return <Card>
        <Header>{markdown}</Header>
        <Body>
            <KeyValueEditor properties={properties}/>
            <MarkdownEditor markdown={markdown} />
        </Body>
    </Card>;
}

function KeyValueEditor({properties}) {
    return <ul>
        {properties.keyValueMap((key, value) => <li>
            <HorizontalLine>
                <label>{key}</label>
                <textedit>{value}</textedit>
            </HorizontalLine>
        </li>)}
    </ul>
}

function isContentCell(cell: RenderedCell) {
    return true;
}

function isMetadataCell(cell: RenderedCell) {
    return true;
}

// TODO: delete those styubs after replacing the callsites with react bootstrap
function HorizontalContainer() {
    return <></>;
}
function Tabs() {
    return <></>;
}
function Card() {
    return <></>;
}
function Graph() {
    return <></>;
}
