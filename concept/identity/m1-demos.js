(function () {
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
    // WebKit resets the output to plain text on form.reset(), removing the
    // spans that decode updates. Only the switches need resetting.
    for (const bit of bits.elements) bit.checked = bit.defaultChecked;
    decode();
  });
  bits.disabled = false;
  form.querySelector(".m1-byte-actions").hidden = false;
  window.addEventListener("pageshow", decode);
  decode();
})();
