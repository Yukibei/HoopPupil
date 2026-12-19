-- 商品订单复用 bball_order 的金额、支付与状态，规格及收货信息作为不可变下单快照。
CREATE TABLE IF NOT EXISTS bball_store_order (
    order_id BIGINT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL COMMENT '下单时单价',
    quantity INT NOT NULL COMMENT '购买数量',
    color VARCHAR(64) NOT NULL COMMENT '颜色快照',
    size VARCHAR(16) NOT NULL DEFAULT '' COMMENT '尺码，无尺码商品为空',
    address VARCHAR(500) NOT NULL COMMENT '收货姓名、电话及地址',
    PRIMARY KEY (order_id),
    CONSTRAINT fk_store_order FOREIGN KEY (order_id) REFERENCES bball_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商城商品订单明细';
