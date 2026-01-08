import { Plugin } from "ckeditor5";
import ColorClassCommand from "./ColorClassCommand";

// Plugin that handles custom color class editing functionality
// Manages conversion between editor model and HTML view for color classes
export default class CustomColorEditing extends Plugin {
  // Plugin identifier
  public static get pluginName(): "CustomColorEditing" {
    return "CustomColorEditing";
  }

  public init(): void {
    const editor = this.editor;

    // Valid CSS color classes that can be applied to text
    const validClasses = ["black", "gray", "blue", "purple", "red", "white"];

    // Helper function to clean up duplicate color classes in HTML
    const cleanupColorClasses = (htmlData: string): string => {
      return htmlData.replace(
        /<span class="([^"]*)">/g,
        (_match: string, classNames: string) => {
          const classes = classNames.split(" ");

          // Separate color classes from other classes
          const colorClasses = classes.filter((cls: string) =>
            validClasses.includes(cls)
          );
          const otherClasses = classes.filter(
            (cls: string) => !validClasses.includes(cls)
          );

          // Keep only the last color class and all other classes
          const finalClasses = [
            ...otherClasses,
            ...(colorClasses.length > 0
              ? [colorClasses[colorClasses.length - 1]]
              : []),
          ].filter(Boolean);

          return finalClasses.length > 0
            ? `<span class="${finalClasses.join(" ")}">`
            : "<span>";
        }
      );
    };

    // Register the colorClass command
    editor.commands.add("colorClass", new ColorClassCommand(editor));

    // Allow colorClass attribute on text elements
    editor.model.schema.extend("$text", { allowAttributes: "colorClass" });
    editor.model.schema.setAttributeProperties("colorClass", {
      isFormatting: true, // Treat like bold/italic formatting
      copyOnEnter: true, // Continue formatting on new lines
    });

    // Convert model colorClass attribute to HTML span with class
    editor.conversion.for("downcast").attributeToElement({
      model: "colorClass",
      view: (attributeValue: string, { writer }) => {
        // Only create span if we have a valid color class
        if (!attributeValue || !validClasses.includes(attributeValue)) {
          return null;
        }
        return writer.createAttributeElement("span", {
          class: attributeValue,
        });
      },
    });

    // Convert HTML spans with color classes back to model attributes
    for (const colorClass of validClasses) {
      editor.conversion.for("upcast").elementToAttribute({
        view: {
          name: "span",
          classes: [colorClass],
        },
        model: {
          key: "colorClass",
          value: colorClass,
        },
      });
    }

    // Override getData to clean up HTML output
    const originalGetData = editor.getData.bind(editor);
    editor.getData = function (options) {
      const data = originalGetData(options);
      return cleanupColorClasses(data);
    };

    // Add cleanup utility method to editor
    const editorWithCleanup = editor as unknown as {
      cleanupColorClasses: () => void;
    };

    editorWithCleanup.cleanupColorClasses = function () {
      const currentData = editor.getData();
      const cleanedData = cleanupColorClasses(currentData);

      // Only update if changes were made
      if (cleanedData !== currentData) {
        editor.setData(cleanedData);
      }
    };
  }
}
