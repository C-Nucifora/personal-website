(function () {
  // The example works in CSS, but a visibility change alone can go unannounced.
  const typo = document.querySelector('[name="typo"]');
  const feedback = document.querySelector("#m1-feedback");
  typo.addEventListener("change", () => {
    const result = document.querySelector(typo.checked ? ".m1-invalid" : ".m1-valid");
    feedback.textContent = result.textContent;
  });

  // The virtual CAN example defines Count as an unsigned byte with
  // multiplier 2 and offset 1.
  const form = document.querySelector(".m1-byte");
  const bits = form.querySelector("fieldset");
  const hex = form.querySelector("[data-hex]");
  const equation = form.querySelector("[data-equation]");
  const count = form.querySelector("[data-count]");

  function decode() {
    let byte = 0;
    for (const bit of bits.elements) {
      if (bit.checked) byte += Number(bit.value);
    }
    hex.textContent = "0x" + byte.toString(16).toUpperCase().padStart(2, "0");
    equation.textContent = byte + " × 2 + 1";
    count.textContent = String(byte * 2 + 1);
  }

  bits.addEventListener("change", decode);
  form.querySelector("button").addEventListener("click", () => {
    form.reset();
    decode();
  });
  bits.disabled = false;
  form.querySelector(".m1-byte-actions").hidden = false;
  window.addEventListener("pageshow", decode);
  decode();
})();
