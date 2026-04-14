
const get_room_code = () => {
    const chars = "1234567890qwertyuiopasdfghjklxcvbnm";
    chars.toUpperCase();
    let str = '';
    for (let index = 0; chars < 6; index++) {
        const random = Math.floor(Math.random() * chars.length);
        str += chars[random];
    }
    return str;
}


class Room {
    constructor() {
        this.room_code = get_room_code();
    }
}