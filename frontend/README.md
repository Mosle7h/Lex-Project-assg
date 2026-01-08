## Running the frontend

You have the option to run the frontend using docker or natively in your terminal. For docker, see main readme in the root repo.

**Natively:**
We use [pnpm](https://pnpm.io/)

```bash
pnpm install
pnpm start
```

Accessible via http://localhost:3000

## Frameworks used

It is **super important** that you feel comfortable with the main frameworks used in this project. Please read about each one carefully, and you must read at least the basics in the official documentation for the ones you're not familiar with. Otherwise, things will not make sense in the codebase.

### Styling

This project uses [Tailwind CSS](https://tailwindcss.com/) for styling.

### Shadcn

Add components using [Shadcn](https://ui.shadcn.com/).

```bash
pnpm dlx shadcn@latest add button
```

### Routing

This project uses [TanStack Router](https://tanstack.com/router). The setup is a file based router. Which means that the routes are managed as files in `src/routes`.
Please read into TS Router's documentation to get an idea of how it works, mainly around routes, loaders, and `Link`.

### React-Query

React-Query is an excellent library for fetching external data and managing fetching state and cache.

You can find out everything you need to know on how to use React-Query in the [React-Query documentation](https://tanstack.com/query/latest/docs/framework/react/overview). Please read a bit about `useQuery` and `useMutation` as they are the main features we use in this project.

## Frontent project structure

- `src/routes/`: contains **routing** logic and the **page component** for each route. If you navigate to `localhost:3000/`, you will see the contents of `src/routes/index.tsx`. If you navigate to `localhost:3000/concept-projects`, you will see the contents of `src/routes/concept-projects/index.tsx`. If you navigate to `localhost:3000/concept-projects/{some id}`, it's the contents of `src/routes/concept-projects/$projectId.tsx`. Etc. Make sure to see the contents of `src/routes/__root.tsx` as it contains some logic that is inherited in the rest of the paths (like authentication).
- `src/services`: contains the api calls to the backend
- `src/hooks`: wraps the api calls from `services` inside Tanstack Query hooks.
- `src/components`: self explanatory. The folders inside this are a bit untidy, but `src/components/ui` mainly contains components taken from _Shadcn UI_
- Types can be found in `src/types/api.ts`.
- The rest is most likely deprecated, not important

<!-- # OLD - SKIP

## State Management

Another common requirement for React applications is state management. There are many options for state management in React. TanStack Store provides a great starting point for your project.

First you need to add TanStack Store as a dependency:

```bash
pnpm install @tanstack/store
```

Now let's create a simple counter in the `src/App.tsx` file as a demonstration.

```tsx
import { useStore } from "@tanstack/react-store";
import { Store } from "@tanstack/store";
import "./App.css";

const countStore = new Store(0);

function App() {
  const count = useStore(countStore);
  return (
    <div>
      <button onClick={() => countStore.setState((n) => n + 1)}>
        Increment - {count}
      </button>
    </div>
  );
}

export default App;
```

One of the many nice features of TanStack Store is the ability to derive state from other state. That derived state will update when the base state updates.

Let's check this out by doubling the count using derived state.

```tsx
import { useStore } from "@tanstack/react-store";
import { Store, Derived } from "@tanstack/store";
import "./App.css";

const countStore = new Store(0);

const doubledStore = new Derived({
  fn: () => countStore.state * 2,
  deps: [countStore],
});
doubledStore.mount();

function App() {
  const count = useStore(countStore);
  const doubledCount = useStore(doubledStore);

  return (
    <div>
      <button onClick={() => countStore.setState((n) => n + 1)}>
        Increment - {count}
      </button>
      <div>Doubled - {doubledCount}</div>
    </div>
  );
}

export default App;
```

We use the `Derived` class to create a new store that is derived from another store. The `Derived` class has a `mount` method that will start the derived store updating.

Once we've created the derived store we can use it in the `App` component just like we would any other store using the `useStore` hook.

You can find out everything you need to know on how to use TanStack Store in the [TanStack Store documentation](https://tanstack.com/store/latest). -->
