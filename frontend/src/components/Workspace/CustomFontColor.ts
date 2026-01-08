import { Plugin } from "ckeditor5";
import CustomColorEditing from "./CustomFontColorEditing";
import CustomColorUI from "./CustomFontColorUI";

/**
 * Custom Font Color Plugin for CKEditor 5
 *
 * This plugin replaces the default font color picker with a custom dropdown
 * that applies predefined CSS classes.
 *
 * The plugin consists of two main parts:
 * - CustomColorEditing: Handles the model/view conversion and command logic
 * - CustomColorUI: Provides the dropdown interface for color selection
 *
 * Supported color classes: black, gray, blue, purple, red, white
 */
export default class CustomFontColor extends Plugin {
  // Required plugins for this custom font color functionality
  public static get requires() {
    return [CustomColorEditing, CustomColorUI] as const;
  }

  //Plugin identifier used by CKEditor
  public static get pluginName(): "CustomFontColor" {
    return "CustomFontColor";
  }
}
