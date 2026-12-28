export interface WebviewCommand<State> {
    integrate(state: State): State;
}
