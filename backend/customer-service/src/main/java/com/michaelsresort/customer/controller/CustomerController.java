package com.michaelsresort.customer.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.michaelsresort.customer.dto.CustomerDto;
import com.michaelsresort.customer.dto.UpsertCustomerRequest;
import com.michaelsresort.customer.service.CustomerService;

@RestController
@RequestMapping("/api/v1/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public ResponseEntity<List<CustomerDto>> getAllCustomers(@RequestParam(value = "search", required = false) String search) {
        return ResponseEntity.ok(customerService.getAllCustomers(search));
    }

    @GetMapping("/{customerRef}")
    public ResponseEntity<CustomerDto> getCustomerByRef(@PathVariable("customerRef") String customerRef) {
        return customerService.getCustomerByRef(customerRef)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/upsert")
    public ResponseEntity<CustomerDto> upsertCustomer(@RequestBody UpsertCustomerRequest req) {
        return ResponseEntity.ok(customerService.upsertCustomer(req));
    }

    @PutMapping("/{customerRef}")
    public ResponseEntity<CustomerDto> updateCustomer(
            @PathVariable("customerRef") String customerRef,
            @RequestBody UpsertCustomerRequest req) {
        return customerService.updateCustomer(customerRef, req)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping
    public ResponseEntity<?> purgeAllCustomers() {
        customerService.purgeAllCustomers();
        return ResponseEntity.ok(java.util.Map.of("success", true, "message", "All customer records purged successfully."));
    }

    @DeleteMapping("/{customerRef}")
    public ResponseEntity<?> deleteCustomer(@PathVariable("customerRef") String customerRef) {
        boolean ok = customerService.deleteCustomer(customerRef);
        return ok ? ResponseEntity.ok().build() : ResponseEntity.notFound().build();
    }
}
