import { Command } from "ckeditor5";

/**
 * Command for applying predefined color classes to text in CKEditor
 *
 * This command ensures only one color class is applied at a time
 * and provides automatic cleanup of duplicate classes.
 *
 */
export default class ColorClassCommand extends Command {
  // Current color class value of the selection
  public value: string | null = null;

  // Updates the command state based on current selection
  // Called automatically by CKEditor when selection changes
  refresh(): void {
    const selection = this.editor.model.document.selection;
    this.value = selection.getAttribute("colorClass") as string | null;
    this.isEnabled = true;
  }

  // Executes the color class command to apply or remove color formatting
  execute(options: { value: string | null }): void {
    const { value } = options;

    // Valid CSS color classes that can be applied
    const validClasses = ["black", "gray", "blue", "purple", "red", "white"];

    this.editor.model.change((writer) => {
      const selection = this.editor.model.document.selection;

      // Handle collapsed selection (cursor position)
      if (selection.isCollapsed) {
        // Remove any existing color class attributes
        for (const colorClass of validClasses) {
          writer.removeSelectionAttribute(colorClass);
        }
        writer.removeSelectionAttribute("colorClass");

        // Apply new color class if provided
        if (value) {
          writer.setSelectionAttribute("colorClass", value);
        }
      } else {
        // Handle text selection
        // Apply color to all selected text ranges
        for (const range of selection.getRanges()) {
          // Remove any existing color class attributes from the range
          for (const colorClass of validClasses) {
            writer.removeAttribute(colorClass, range);
          }
          writer.removeAttribute("colorClass", range);

          // Apply new color class if provided
          if (value) {
            writer.setAttribute("colorClass", value, range);
          }
        }
      }
    });

    // Schedule cleanup to remove any duplicate color classes
    // Uses timeout to ensure model changes are processed first
    setTimeout(() => {
      const editorWithCleanup = this.editor as unknown as {
        cleanupColorClasses?: () => void;
      };
      editorWithCleanup.cleanupColorClasses?.();
    }, 100);
  }
}
