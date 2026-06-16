class Animal {
    static {
        this.prototype.name = undefined;
    }
    name;
}
class Dog extends Animal {
    static {
        this.prototype.breed = undefined;
    }
    breed;
    bark() { }
}
export {};
