---
title: Russian stress mark
path: /russian-stress/
---

<!-- markdownlint-disable MD013 MD033 -->

<p>This is a handy little page for copying the stress mark (acute mark) to clipboard. Useful if your Russian
    keyboard doesn't support it.</p>
<textarea id="copyBuffer">́</textarea>

<script>
    function copyIt() {
        document.getElementById('copyBuffer').select();
        document.execCommand('copy');
    }
</script>

<button onClick="copyIt()">Copy</button>
