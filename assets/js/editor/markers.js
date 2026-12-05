const SEV_TO_MARKER = (monaco, sev) =>
  ({ critical: monaco.MarkerSeverity.Error, high: monaco.MarkerSeverity.Error, medium: monaco.MarkerSeverity.Warning }[sev] ?? monaco.MarkerSeverity.Info);

/** Highlights problem lines (tinted lines, gutter icons, squiggles, hover text). */
export class IssueMarkers {
  constructor(monaco, editor) {
    this.monaco = monaco;
    this.editor = editor;
    this.collection = editor.createDecorationsCollection([]);
    this.issues = []; // same order as the collection
    this.model = null;
    this.timer = null;
    editor.onDidChangeModelContent(() => {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.#syncMarkers(), 300);
    });
  }

  set(model, issues) {
    this.model = model;
    const max = model.getLineCount();
    const list = issues.map((issue) => {
      const start = Math.min(Math.max(1, issue.line), max);
      const end = Math.min(Math.max(start, issue.end_line || start), max);
      return { issue, range: new this.monaco.Range(start, 1, end, model.getLineMaxColumn(end)) };
    });
    this.#apply(list);
  }

  clear() {
    this.collection.clear();
    this.issues = [];
    if (this.model && !this.model.isDisposed()) this.monaco.editor.setModelMarkers(this.model, 'codemate', []);
  }

  rangeOf(id) {
    const i = this.issues.findIndex((x) => x.id === id);
    return i === -1 ? null : this.collection.getRange(i);
  }

  reveal(id) {
    const range = this.rangeOf(id);
    if (!range) return false;
    this.editor.revealLineInCenter(range.startLineNumber);
    this.editor.setSelection(range);
    this.editor.focus();
    return true;
  }

  /** Replaces the issue's lines with `text`. Returns false when the code moved too much. */
  applyFix(id, text) {
    const range = this.rangeOf(id);
    if (!range || !this.model) return false;
    const full = new this.monaco.Range(range.startLineNumber, 1, range.endLineNumber, this.model.getLineMaxColumn(range.endLineNumber));
    this.model.pushStackElement();
    this.model.pushEditOperations([], [{ range: full, text: text.replace(/\n$/, '') }], () => null);
    this.model.pushStackElement();
    this.remove(id);
    return true;
  }

  remove(id) {
    const current = this.issues.map((issue, i) => ({ issue, range: this.collection.getRange(i) }));
    this.#apply(current.filter((x) => x.issue.id !== id && x.range));
  }

  #apply(list) {
    this.issues = list.map((x) => x.issue);
    this.collection.set(list.map(({ issue, range }) => ({
      range,
      options: {
        isWholeLine: true,
        className: `cm-line cm-line-${issue.severity}`,
        glyphMarginClassName: `cm-glyph cm-glyph-${issue.severity}`,
        glyphMarginHoverMessage: { value: issue.title },
        hoverMessage: { value: `**${issue.title}**\n\n${issue.explanation}` },
        stickiness: this.monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
      },
    })));
    this.#syncMarkers();
  }

  #syncMarkers() {
    if (!this.model || this.model.isDisposed()) return;
    const markers = this.issues.flatMap((issue, i) => {
      const r = this.collection.getRange(i);
      if (!r) return [];
      return [{
        severity: SEV_TO_MARKER(this.monaco, issue.severity),
        message: `${issue.title}: ${issue.explanation}`,
        startLineNumber: r.startLineNumber,
        startColumn: this.model.getLineFirstNonWhitespaceColumn(r.startLineNumber) || 1,
        endLineNumber: r.endLineNumber,
        endColumn: this.model.getLineMaxColumn(r.endLineNumber),
        source: 'CodeMate AI',
      }];
    });
    this.monaco.editor.setModelMarkers(this.model, 'codemate', markers);
  }
}
