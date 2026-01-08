import { CKEditor } from "@ckeditor/ckeditor5-react";

// Using the new ckeditor5 package after migration away from predefined builds
// eslint-disable-next-line import/no-unresolved, @typescript-eslint/ban-ts-comment
// @ts-ignore – temporary until official types are published
import { ClassicEditor, Essentials, Paragraph, Bold, Italic } from "ckeditor5";
import { useCallback } from "react";

interface LessonEditorProps {
  content: string;
  onChange: (data: string) => void;
}

const editorConfig = {
  toolbar: [
    "heading",
    "|",
    "bold",
    "italic",
    "link",
    "|",
    "bulletedList",
    "numberedList",
    "|",
    "blockQuote",
    "insertTable",
    "|",
    "undo",
    "redo",
  ],
};

const LessonEditor: React.FC<LessonEditorProps> = ({ content, onChange }) => {
  const handleChange = useCallback(
    (_: unknown, editor: any) => {
      const data = editor.getData();
      onChange(data);
    },
    [onChange]
  );

  return (
    <CKEditor
      editor={ClassicEditor}
      data={content}
      config={editorConfig}
      onChange={handleChange}
    />
  );
};

export default LessonEditor;
