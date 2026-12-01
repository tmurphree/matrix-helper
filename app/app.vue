<template>
    <div class="d-flex flex-column min-vh-100">
        <NuxtRouteAnnouncer />
        <header class="border-bottom">
            <h1 class="h2 mb-2 ms-3">Matrix Helper</h1>
            <p class="text-body-secondary ms-3">Matrix Helper — step through matrix operations with fewer mistakes</p>
        </header>
        <main class="flex-grow-1 py-4">
            <NuxtPage />
        </main>
        <footer class="border-top py-3 mt-auto">
            <div class="container text-center text-body-secondary small">Consider helping someone today.</div>
        </footer>
        <div class="alert alert-primary small-viewport-warning" role="alert">
            This site is intended to be used on larger viewports. Please use a tablet or desktop for the best experience.
        </div>
    </div>
</template>

<script setup>
    useSeoMeta({
        title: 'Matrix Helper',
        description: 'Avoid common mistakes with matrix operations',
    });
</script>

<style scoped>
    .small-viewport-warning {
        display: none;
    }

    /* 576px is Bootstrap's sm breakpoint. Subtract 0.02px so a fractional viewport does not match both sides. */
    @media (max-width: 575.98px) {
        .small-viewport-warning {
            display: block;
        }
    }
</style>
