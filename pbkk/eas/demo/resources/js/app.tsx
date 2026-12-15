import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { createInertiaApp, type ResolvedComponent } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import '../css/app.css';

const appName = import.meta.env.VITE_APP_NAME || 'PresensiKu';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) => {
        const pages = import.meta.glob<ResolvedComponent>('./Pages/**/*.tsx');
        const resolver = pages[`./Pages/${name}.tsx`];
        if (!resolver) {
            throw new Error(`Inertia page not found: ./Pages/${name}.tsx`);
        }
        return resolver();
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
    progress: {
        color: '#0284c7',
    },
});
