import {
  Plugin,
  createDropdown,
  addListToDropdown,
  Collection,
  ViewModel,
} from "ckeditor5";
import type { DropdownView } from "ckeditor5";
import type { Locale } from "ckeditor5";

// Plugin that provides the dropdown UI for custom color selection
export default class CustomFontColorUI extends Plugin {
  public static get pluginName(): "CustomFontColorUI" {
    return "CustomFontColorUI";
  }

  public init(): void {
    const editor = this.editor;
    const t = editor.t;

    // Available color options with CSS classes and hex values
    const colorOptions: {
      className: string;
      title: string;
      label: string;
      hex: string;
    }[] = [
      { className: "black", title: "Black", label: "Black", hex: "#000000" },
      { className: "gray", title: "Gray", label: "Gray", hex: "#6f6c6c" },
      { className: "blue", title: "Blue", label: "Blue", hex: "#61a4eb" },
      { className: "purple", title: "Purple", label: "Purple", hex: "#603b9d" },
      { className: "red", title: "Red", label: "Red", hex: "#f26b6d" },
      {
        className: "white",
        title: "White",
        label: "White (use on dark background)",
        hex: "#ffffff",
      },
    ];

    // Create SVG color swatch icon
    const swatchIcon = (hex: string) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="2" ry="2" fill="${hex}" stroke="rgba(0,0,0,.25)"/></svg>`;

    // Register dropdown component with CKEditor
    editor.ui.componentFactory.add("customFontColor", (locale: Locale) => {
      const dropdownView: DropdownView = createDropdown(locale);

      // Get the colorClass command
      const command = editor.commands.get("colorClass") as
        | {
            value: string | null;
          }
        | undefined;

      // Get hex color for a given color class
      const getHexFor = (cls: string | null) => {
        if (!cls) return "#555555";
        const hit = colorOptions.find((c) => c.className === cls);
        return hit ? hit.hex : "#555555";
      };

      // Try to get CKEditor's native font color icon
      const baseFontColorIcon = (() => {
        try {
          const comp = editor.ui.componentFactory.create("fontColor") as {
            buttonView?: { icon?: string };
          };
          return comp?.buttonView?.icon as string | undefined;
        } catch {
          return undefined;
        }
      })();

      // Update button icon based on current color selection
      const setButtonIcon = () => {
        if (baseFontColorIcon) {
          // Use native CKEditor icon for consistency
          dropdownView.buttonView.set({
            label: t("Font Color"),
            tooltip: true,
            icon: baseFontColorIcon,
          });
        } else {
          // Use color swatch as fallback
          const current = command?.value ?? null;
          const hex = getHexFor(current);
          dropdownView.buttonView.set({
            label: t("Font Color"),
            tooltip: true,
            icon: swatchIcon(hex),
          });
        }
      };

      setButtonIcon();

      // Bind dropdown state to command state
      if (command) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dropdownView.bind("isEnabled").to(command as any);
        } catch {
          // Fallback if binding fails
        }
      }

      // Update icon when selection color changes
      editor.model.document.selection.on("change:attribute", setButtonIcon);

      // Create dropdown items
      const items = new Collection();

      // Add remove color option
      items.add({
        type: "button",
        model: new ViewModel({
          label: t("Remove color"),
          withText: true,
          commandName: "colorClass",
          commandValue: null,
          role: "menuitemradio",
        }),
      });

      // Add color options
      for (const option of colorOptions) {
        items.add({
          type: "button",
          model: new ViewModel({
            label: t(option.label),
            withText: true,
            icon: swatchIcon(option.hex),
            commandName: "colorClass",
            commandValue: option.className,
            role: "menuitemradio",
          }),
        });
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      addListToDropdown(dropdownView, items as any);

      // Handle color selection
      dropdownView.on("execute", (evt) => {
        const src = (evt as unknown as { source?: unknown }).source as
          | {
              commandName: string;
              commandValue: string | null;
            }
          | undefined;

        if (!src) {
          return;
        }

        // Execute color command and return focus to editor
        editor.execute(src.commandName, { value: src.commandValue });
        editor.editing.view.focus();
      });

      return dropdownView;
    });
  }
}
