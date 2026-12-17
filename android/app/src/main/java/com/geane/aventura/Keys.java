package com.geane.aventura;

/** Estado de los controles (teclado físico o botones táctiles). */
public class Keys {
    public boolean left;
    public boolean right;
    public boolean jump;
    public boolean run;

    public void releaseJump() {
        jump = false;
    }
}
