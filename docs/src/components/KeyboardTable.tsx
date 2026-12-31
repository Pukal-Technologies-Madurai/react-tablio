import PropsTable from './PropsTable';

export default function KeyboardTable() {
  return <PropsTable head={['Action', 'Keys']} rows={[
    { name: 'Move between cells', type: 'Arrow keys', description: 'Navigate the grid from a focused cell.' },
    { name: 'Jump within the grid', type: 'Home / End / Page Up / Page Down', description: 'Navigate to column edges or move a viewport at a time.' },
    { name: 'Select a row', type: 'Space', description: 'Toggle the focused row when selection is enabled.' },
    { name: 'Select all rows', type: 'Ctrl or Cmd + A', description: 'When selection of several rows is enabled.' },
    { name: 'Edit a cell', type: 'Enter / F2', description: 'Begin editing an editable cell. Enter commits; Escape cancels.' },
    { name: 'Save and go to the next cell', type: 'Tab / Shift + Tab', description: 'While editing. An invalid value keeps the editor open.' },
    { name: 'Go through the cells', type: 'Tab / Shift + Tab', description: 'Leaves the grid instead with tabNavigation="exit".' },
    { name: 'Select a cell range', type: 'Shift + arrow keys', description: 'When cell selection is enabled.' },
    { name: 'Open or close details', type: 'Alt + Enter', description: 'When rows have a detail panel.' },
    { name: 'Go to the header', type: 'Up', description: 'From the first row.' },
    { name: 'Copy / paste', type: 'Ctrl or Cmd + C / V', description: 'Uses cell selection and the clipboard. Paste requires an application callback.' },
    { name: 'Fill down / right', type: 'Ctrl or Cmd + D / R', description: 'Copies the first row or column of the range when the fill handle is enabled.' },
    { name: 'Move a row', type: 'Alt + Up / Down', description: 'When onRowReorder is set and the grid is not sorted, grouped or a tree.' },
    { name: 'Open or close a tree or group row', type: 'Right / Left', description: 'In the first column. Left on a closed row moves to its parent.' },
    { name: 'Move between headers', type: 'Left / Right / Home / End', description: 'The header is one Tab stop. Down moves into the rows.' },
    { name: 'Resize a column', type: 'Shift + Left / Right', description: 'Changes the width of the focused header’s column by 10 pixels.' },
    { name: 'Open the column menu', type: 'Alt + Down', description: 'From a header. The menu key and Shift + F10 work too.' },
  ]} />;
}
