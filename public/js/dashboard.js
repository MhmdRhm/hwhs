const chkboxes = document.querySelectorAll(".attendent_chkbox");

chkboxes.forEach(chkbox => {
    chkbox.addEventListener("change", (event) => {
        const attendent_input = document.querySelector(`.attendent_input_${event.target.dataset.sid}`);
        attendent_input.value = attendent_input.value == "on" ? "off" : "on";
    });
});