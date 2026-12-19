package hoop.ballshow.market.store;

import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.market.store.mapper.StoreOrderMapper;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.service.IOrderService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;
import java.util.UUID;

@Service
public class StoreOrderService {
    private final StoreCatalog catalog;
    private final StoreOrderMapper mapper;
    private final IOrderService orders;

    public StoreOrderService(StoreCatalog catalog, StoreOrderMapper mapper, IOrderService orders) {
        this.catalog = catalog;
        this.mapper = mapper;
        this.orders = orders;
    }

    @Transactional(rollbackFor = Exception.class)
    public StoreOrder create(Long userId, StoreOrderRequest request) {
        StoreProduct product = catalog.get(request.getProductCode());
        String size = request.getSize() == null ? "" : request.getSize().trim();
        if (product.getSizes().isEmpty() ? !size.isEmpty() : !product.getSizes().contains(size)) {
            throw new ServiceException("请选择有效的商品尺码");
        }
        int quantity = request.getQuantity();
        if (quantity < 1 || quantity > 9) throw new ServiceException("购买数量应为1至9件");
        String address = request.getAddress().trim();
        if (address.length() < 10) throw new ServiceException("请填写完整的收货姓名、电话和地址");
        BigDecimal amount = product.getPrice().multiply(BigDecimal.valueOf(quantity));
        BballOrder order = orders.createOrder(userId, BballOrder.TYPE_STORE,
            product.getCode(), product.getName(), amount, "mock");
        StoreOrder detail = new StoreOrder();
        detail.setOrderId(order.getOrderId());
        detail.setUnitPrice(product.getPrice());
        detail.setQuantity(quantity);
        detail.setColor(product.getColor());
        detail.setSize(size);
        detail.setAddress(address);
        if (mapper.insertDetail(detail) != 1) throw new ServiceException("订单明细保存失败");
        return get(userId, order.getOrderNo());
    }

    public List<StoreOrder> list(Long userId, Integer status) {
        return mapper.selectByUser(userId, status);
    }

    public StoreOrder get(Long userId, String orderNo) {
        StoreOrder order = mapper.selectByOrderNo(orderNo, userId);
        if (order == null) throw new ServiceException("订单不存在或无权访问");
        return order;
    }

    @Transactional(rollbackFor = Exception.class)
    public StoreOrder pay(Long userId, String orderNo) {
        StoreOrder order = mapper.lockByOrderNo(orderNo, userId);
        if (order == null) throw new ServiceException("订单不存在或无权访问");
        if (order.isPaid()) return order;
        if (!Integer.valueOf(BballOrder.STATUS_PENDING).equals(order.getStatus())
            || !order.getExpireTime().after(new Date())) {
            throw new ServiceException("订单已关闭或超时，请重新下单");
        }
        // 与现有商城一致：模拟渠道仅用于本地联调，支付状态统一写回主订单。
        if (!orders.handlePaySuccess(orderNo, "MOCK_" + UUID.randomUUID(), order.getAmount())) {
            throw new ServiceException("订单状态已变化，请刷新后重试");
        }
        return get(userId, orderNo);
    }

    @Transactional(rollbackFor = Exception.class)
    public void close(Long userId, String orderNo) {
        get(userId, orderNo);
        if (orders.closeOrder(orderNo, userId) != 1) {
            throw new ServiceException("订单状态已变化，请刷新后重试");
        }
    }
}
