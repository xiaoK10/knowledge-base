import MDEditor from '@uiw/react-md-editor';

export default function ArticleEditor({ value, onChange }) {
  return (
    <div data-color-mode="light">
      <MDEditor
        value={value}
        onChange={onChange}
        height={500}
        preview="live"
        visibleDragbar={false}
        hideToolbar={false}
        toolbarBottom={false}
        textareaProps={{
          placeholder: '请输入 Markdown 内容...',
        }}
        commands={[
          'bold',
          'italic',
          'strikethrough',
          'divider',
          'title1',
          'title2',
          'title3',
          'divider',
          'quote',
          'code',
          'codeBlock',
          'divider',
          'unorderedList',
          'orderedList',
          'divider',
          'link',
          'image',
          'divider',
          'table',
          'hr',
        ]}
        extraCommands={[]}
        enableScroll={true}
      />
    </div>
  );
}
