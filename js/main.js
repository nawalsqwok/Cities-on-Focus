// ini nunggu semua elemen html selesai dimuat sebelum manipulasi DOM
document.addEventListener("DOMContentLoaded",() => {
    const navLinks = document.querySelectorAll(".nav-link");
    const section = document.querySelectorAll("section[id]");

    // Mengatur status menu aktif saat diklik
    navLinks.forEach((link)=>{
        link.addEventListener("click", () =>{
            navLinks.forEach((item) => item.removeAttribute("aria-current"));
            link.setAttribute("aria-current", "page");

            console.log("Menu aktif sekarang:", link.textContent.trim());
        });
    });

    // Memperbarui menu aktif otomatis berdasarkan posisi scroll
    const updateActiveNavOnScroll = () => {
        const scrollPosition = window.scrollY + 120;

        section.forEach((section) => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            const id = section.getAttribute("id");

            if (scrollPosition >= top && scrollPosition < top + height) {
                navLinks.forEach((link) => {
                    link.removeAttribute("aria-current");
                    if (link.getAttribute("href") === `#${id}`) {
                        link.setAttribute("aria-current", "page");
                    }
                });
            }
        });
    };
    window.addEventListener("scroll", updateActiveNavOnScroll);

    const arrow = document.querySelector(".arrow-down");

    if (arrow) {
        arrow.style.display = "inline-block";
        arrow.style.color = "#000000";
        arrow.style.textShadow = "0 0 6px rgb(255, 255, 255), 0 0 14px rgba(255, 230, 150, 0.8)";
        arrow.animate(
            [
                { transform: "translateY(0px)" },
                { transform: "translateY(5px)" },
                { transform: "translateY(0px)" }
            ],
            {
                duration: 1200,
                iterations: Infinity,
                easing: "ease-in-out"
            }
        );
    }

    console.log("DOMContentLoaded jalan! Rangka HTML sudah siap.");
    console.log("Jumlah navLinks", navLinks.length);
    console.log("Isi navLinks", navLinks)
    console.log("Jumlah section ber-id:", section.length);
    console.log("Daftar section ber-id:", section);

});