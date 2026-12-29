# React Tablio with Next.js, Tailwind CSS and shadcn/ui

```sh
npm install
npm run dev
```

- `/`: `DataGrid` in the App Router. A server component loads the rows; a client component defines the columns.
- `/tailwind`: a table built from `useTablio` and Tailwind classes, without the grid's stylesheet.
- `/shadcn`: the same hook with shadcn/ui components, selection and inline editing. The files in `components/ui` are small stand-ins; replace them with `npx shadcn add button input table`.
