import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { javascript } from '@codemirror/lang-javascript'; // Replace with pine if available

const ChatCodeEditor = ({ code, height = 'auto' }) => (
  <div
    style={{
      width: '100%',
      minWidth: 0,
      maxWidth: '100%',
      minHeight: 80,
      maxHeight: '40vh', // Responsive max height
      borderRadius: 8,
      overflow: 'auto', // allow vertical scroll if needed
      boxSizing: 'border-box',
    }}
  >
    <CodeMirror
      value={code || ''}
      height="auto"
      theme={oneDark}
      extensions={[javascript()]} // Replace with pine() if you have a PineGen extension
      editable={false}
      basicSetup={{ lineNumbers: true }}
      style={{
        fontSize: 14,
        borderRadius: 8,
        width: '100%',
        minWidth: 0,
        maxWidth: '100%',
        minHeight: 80,
        maxHeight: '40vh',
        boxSizing: 'border-box',
      }}
    />
  </div>
);

export default ChatCodeEditor; 